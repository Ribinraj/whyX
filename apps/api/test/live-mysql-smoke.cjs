const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const base = process.env.WHYX_BASE_URL;
if (!base) throw new Error('WHYX_BASE_URL is required.');
const runSeed = String(Date.now()).slice(-8);
const runTag = `${runSeed}-${process.pid}`;
const customerMobile = `98${runSeed}`;
const outsiderMobile = `97${String((Number(runSeed) + 1) % 100_000_000).padStart(8, '0')}`;
const quotationFixture = readFileSync(
  join(__dirname, 'fixtures', 'quotation-chair-damage-v2.webp'),
);

async function call(
  path,
  { method = 'GET', token, headers = {}, body, expected = [200, 201] } = {},
) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json();
  if (!expected.includes(response.status)) {
    const code = payload?.error?.code ?? 'UNKNOWN_ERROR';
    const message = payload?.error?.message ?? 'No safe error message';
    throw new Error(`${method} ${path} -> ${response.status} ${code}: ${message}`);
  }
  return { status: response.status, payload };
}

async function login(mobile, actorType, purpose = 'LOGIN', name) {
  const requested = await call('/auth/otp/request', {
    method: 'POST',
    body: { mobile, actorType, purpose },
  });
  assert.match(requested.payload.data.developmentOtp, /^\d{6}$/);
  const verified = await call('/auth/otp/verify', {
    method: 'POST',
    body: {
      mobile,
      actorType,
      purpose,
      otp: requested.payload.data.developmentOtp,
      ...(name ? { name } : {}),
    },
  });
  assert.equal(typeof verified.payload.data.tokens.accessToken, 'string');
  return verified.payload.data.tokens.accessToken;
}

async function uploadImage(
  token,
  purpose,
  {
    bytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
    mimeType = 'image/png',
    filename = `${purpose.toLowerCase()}.png`,
  } = {},
) {
  const form = new FormData();
  form.set('purpose', purpose);
  form.set('file', new Blob([bytes], { type: mimeType }), filename);
  const response = await fetch(`${base}/media/uploads`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`POST /media/uploads -> ${response.status} ${payload?.error?.code ?? 'UNKNOWN_ERROR'}`);
  }
  assert.equal(payload.data.purpose, purpose);
  assert.equal(typeof payload.data.storageKey, 'string');
  assert.equal(payload.data.mimeType, mimeType);
  assert.equal(payload.data.sizeBytes, bytes.length);
  return payload.data;
}

async function readPrivateMedia(token, contentUrl, expectedStatus = 200) {
  const response = await fetch(`${base}${contentUrl}`, {
    headers: { authorization: `Bearer ${token}`, accept: 'image/webp' },
  });
  assert.equal(response.status, expectedStatus);
  return {
    response,
    bytes: Buffer.from(await response.arrayBuffer()),
  };
}

async function main() {
  const checkpoints = [];
  const health = await call('/health');
  assert.equal(health.payload.data.status, 'ok');
  checkpoints.push('health');

  const serviceability = await call('/locations/pincodes/570001/serviceability');
  assert.equal(serviceability.payload.data.serviceable, true);
  checkpoints.push('pincode-serviceability');

  const customerToken = await login(
    customerMobile,
    'CUSTOMER',
    'REGISTRATION',
    'Smoke Customer',
  );
  const address = await call('/customers/me/addresses', {
    method: 'POST',
    token: customerToken,
    body: {
      label: 'Home',
      recipientName: 'Smoke Customer',
      mobile: customerMobile,
      houseBuilding: '12',
      street: 'Devaraj Urs Road',
      locality: 'Mysuru Central',
      city: 'Mysuru',
      state: 'Karnataka',
      pincode: '570001',
      latitude: 12.2958,
      longitude: 76.6394,
      isDefault: true,
    },
  });
  checkpoints.push('customer-auth-address');

  const services = await call('/services?pincode=570001&page=1&pageSize=20');
  const electrician = services.payload.data.find(
    (item) => item.slug === 'electrician-visit',
  );
  assert.ok(electrician);
  const originalUnitPricePaise = electrician.basePricePaise;
  const cart = await call('/cart/items', {
    method: 'POST',
    token: customerToken,
    body: {
      serviceId: electrician.id,
      quantity: 1,
      pincode: '570001',
      addOns: [],
    },
  });
  assert.equal(cart.payload.data.items[0].unitPricePaise, originalUnitPricePaise);
  assert.ok(Number.isSafeInteger(cart.payload.data.grandTotalPaise));
  const cartToken = cart.payload.data.token;
  checkpoints.push('catalogue-cart-pricing');

  const checkoutBody = {
    addressId: address.payload.data.id,
    scheduledStart: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    paymentMethod: 'ONLINE_GATEWAY',
  };
  const preview = await call('/checkout/preview', {
    method: 'POST',
    token: customerToken,
    headers: { 'x-cart-token': cartToken },
    body: checkoutBody,
  });
  assert.equal(preview.payload.data.grandTotalPaise, cart.payload.data.grandTotalPaise);
  const booking = await call('/checkout', {
    method: 'POST',
    token: customerToken,
    headers: {
      'x-cart-token': cartToken,
      'idempotency-key': `fixed-checkout-${runTag}`,
    },
    body: checkoutBody,
  });
  const repeatedBooking = await call('/checkout', {
    method: 'POST',
    token: customerToken,
    headers: {
      'x-cart-token': cartToken,
      'idempotency-key': `fixed-checkout-${runTag}`,
    },
    body: checkoutBody,
  });
  assert.equal(repeatedBooking.payload.data.id, booking.payload.data.id);
  assert.equal(booking.payload.data.items[0].unitPricePaise, originalUnitPricePaise);
  const bookingId = booking.payload.data.id;
  const paymentId = booking.payload.data.payments[0].id;
  const captured = await call(`/payments/${paymentId}/development/capture`, {
    method: 'POST',
    token: customerToken,
    headers: { 'idempotency-key': `fixed-capture-${runTag}` },
  });
  assert.equal(captured.payload.data.status, 'CAPTURED');
  assert.equal(captured.payload.data.serviceRequest.status, 'AWAITING_ASSIGNMENT');
  checkpoints.push('checkout-idempotency-payment');

  const cashCart = await call('/cart/items', {
    method: 'POST',
    token: customerToken,
    body: {
      serviceId: electrician.id,
      quantity: 1,
      pincode: '570001',
      addOns: [],
    },
  });
  const cashBooking = await call('/checkout', {
    method: 'POST',
    token: customerToken,
    headers: {
      'x-cart-token': cashCart.payload.data.token,
      'idempotency-key': `cash-checkout-${runTag}`,
    },
    body: {
      addressId: address.payload.data.id,
      scheduledStart: new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString(),
      paymentMethod: 'CASH',
    },
  });
  assert.equal(cashBooking.payload.data.status, 'AWAITING_ASSIGNMENT');
  assert.equal(cashBooking.payload.data.payments[0].method, 'CASH');
  assert.equal(cashBooking.payload.data.payments[0].status, 'PENDING');
  checkpoints.push('cash-checkout-awaits-assignment');

  const adminToken = await login('7756873424', 'SYSTEM_USER');
  const adminResources = await Promise.all([
    call('/admin/categories?page=1&pageSize=20', { token: adminToken }),
    call('/admin/services?page=1&pageSize=20', { token: adminToken }),
    call('/admin/catalogue/pricing-options?page=1&pageSize=20', { token: adminToken }),
    call('/admin/serviceability/pincodes?page=1&pageSize=20', { token: adminToken }),
    call('/admin/serviceability/cities?page=1&pageSize=20', { token: adminToken }),
    call('/admin/system-users?page=1&pageSize=20', { token: adminToken }),
    call('/admin/customers?page=1&pageSize=20', { token: adminToken }),
    call('/admin/payments?page=1&pageSize=20', { token: adminToken }),
    call('/admin/notifications?page=1&pageSize=20', { token: adminToken }),
    call('/admin/audit-logs?page=1&pageSize=20', { token: adminToken }),
  ]);
  adminResources.forEach((resource) => {
    assert.ok(Array.isArray(resource.payload.data));
    assert.ok(Number.isSafeInteger(resource.payload.meta.total));
  });
  const settings = await call('/admin/settings', { token: adminToken });
  assert.equal(settings.payload.data.providerModesReadOnly, true);
  assert.equal('googleMapsApiKey' in settings.payload.data, false);
  assert.equal('paymentSecret' in settings.payload.data, false);
  const savedSettings = await call('/admin/settings', {
    method: 'PUT',
    token: adminToken,
    body: {
      companyName: settings.payload.data.companyName,
      supportPhone: settings.payload.data.supportPhone,
      supportEmail: settings.payload.data.supportEmail,
      slotDuration: settings.payload.data.slotDuration,
      bookingLeadMinutes: settings.payload.data.bookingLeadMinutes,
      bookingWindowDays: settings.payload.data.bookingWindowDays,
      cancellationHours: settings.payload.data.cancellationHours,
      quotationExpiryDays: settings.payload.data.quotationExpiryDays,
      invoicePrefix: settings.payload.data.invoicePrefix,
    },
  });
  assert.equal(savedSettings.payload.data.companyName, settings.payload.data.companyName);
  checkpoints.push('admin-live-resources-settings');

  const category = adminResources[0].payload.data[0];
  const adminService = adminResources[1].payload.data.find((item) => item.id === electrician.id);
  const city = adminResources[4].payload.data.find((item) => item.slug === 'mysuru');
  assert.ok(category && adminService && city);
  await call(`/admin/categories/${category.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { active: category.active },
  });
  const pricingOption = await call('/admin/catalogue/pricing-options', {
    method: 'POST',
    token: adminToken,
    body: {
      type: 'ADD_ON',
      serviceId: adminService.id,
      name: 'Smoke-tested add-on',
      code: `SMOKE_${runSeed}`,
      pricePaise: 10_000,
      taxRateBps: 1_800,
      estimatedDurationMinutes: 5,
      maximumQuantity: 1,
      active: true,
    },
  });
  await call(`/admin/catalogue/pricing-options/${pricingOption.payload.data.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { type: 'ADD_ON', name: 'Smoke-tested add-on updated' },
  });
  const testPincode = await call('/admin/serviceability/pincodes', {
    method: 'POST',
    token: adminToken,
    body: {
      code: `599${runSeed.slice(-3)}`,
      cityId: city.id,
      locality: 'Admin integration test locality',
      categoryIds: [adminService.categoryId],
      serviceIds: [adminService.id],
      active: true,
    },
  });
  await call(`/admin/serviceability/pincodes/${testPincode.payload.data.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { locality: 'Admin integration test locality updated' },
  });
  const reconciled = await call(`/admin/payments/${paymentId}/reconcile`, {
    method: 'POST',
    token: adminToken,
    body: { settlementReference: `SMOKE-SETTLEMENT-${runTag}`, note: 'Automated live contract check' },
  });
  assert.equal(reconciled.payload.data.reconciliationStatus, 'MATCHED');
  checkpoints.push('admin-live-catalogue-location-finance-mutations');
  const dashboard = await call('/admin/dashboard', { token: adminToken });
  assert.ok(Number.isSafeInteger(dashboard.payload.data.revenuePaise));
  assert.equal(dashboard.payload.data.timezone, 'Asia/Kolkata');
  assert.ok(Array.isArray(dashboard.payload.data.bookingTrend));
  assert.ok(Array.isArray(dashboard.payload.data.pipeline));
  assert.ok(Array.isArray(dashboard.payload.data.activity));
  assert.ok(Array.isArray(dashboard.payload.data.unassigned));
  assert.equal(
    dashboard.payload.data.bookingTrend.reduce((sum, bucket) => sum + bucket.bookings, 0),
    dashboard.payload.data.todaysBookings,
  );
  const employees = await call(
    `/admin/employees?page=1&pageSize=20&pincode=570001&serviceId=${electrician.id}`,
    {
    token: adminToken,
    },
  );
  const employee = employees.payload.data.find(
    (item) => item.employeeCode === 'WHYX-E-001',
  );
  assert.ok(employee);
  const secondRequiredService = services.payload.data.find(
    (item) => item.id !== electrician.id,
  );
  assert.ok(secondRequiredService);
  const filterProbeCode = `FILTER-${runSeed}`;
  const filterProbe = await call('/admin/employees', {
    method: 'POST',
    token: adminToken,
    body: {
      name: `Filter Probe ${runSeed}`,
      mobile: `96${runSeed}`,
      employeeCode: filterProbeCode,
      employmentType: 'IN_HOUSE',
      serviceIds: [electrician.id],
      active: true,
      available: true,
    },
  });
  const searchOnlyEmployees = await call(
    `/admin/employees?page=1&pageSize=100&search=${encodeURIComponent(filterProbeCode)}`,
    { token: adminToken },
  );
  assert.ok(
    searchOnlyEmployees.payload.data.some((item) => item.id === filterProbe.payload.data.id),
  );
  const locationAndSearchEmployees = await call(
    `/admin/employees?page=1&pageSize=100&pincode=570001&search=${encodeURIComponent(filterProbeCode)}`,
    { token: adminToken },
  );
  assert.equal(locationAndSearchEmployees.payload.meta.total, 0);
  const allServicesParams = new URLSearchParams({ page: '1', pageSize: '100' });
  allServicesParams.append('serviceIds', electrician.id);
  allServicesParams.append('serviceIds', secondRequiredService.id);
  const everyServiceEmployees = await call(
    `/admin/employees?${allServicesParams.toString()}`,
    { token: adminToken },
  );
  assert.ok(
    everyServiceEmployees.payload.data.some((item) => item.id === employee.id),
  );
  assert.ok(
    !everyServiceEmployees.payload.data.some((item) => item.id === filterProbe.payload.data.id),
  );
  const employeeFilterProof = {
    probeEmployeeId: filterProbe.payload.data.id,
    searchOnlyMatches: searchOnlyEmployees.payload.meta.total,
    pincodeAndSearchMatches: locationAndSearchEmployees.payload.meta.total,
    requiredServiceIds: [electrician.id, secondRequiredService.id],
    everyServiceMatches: everyServiceEmployees.payload.meta.total,
    probeWithOnlyFirstServiceExcluded: true,
  };
  const prematureCompletion = await call(`/bookings/${bookingId}/status`, {
    method: 'POST',
    token: customerToken,
    body: { status: 'COMPLETED' },
    expected: [403],
  });
  assert.equal(prematureCompletion.payload.error.code, 'BOOKING_TRANSITION_FORBIDDEN');
  const employeeToken = await login('9000000003', 'SYSTEM_USER');
  const employeeAssignmentDenial = await call(
    `/admin/bookings/${bookingId}/assignments`,
    {
      method: 'POST',
      token: employeeToken,
      body: { employeeId: employee.id },
      expected: [403],
    },
  );
  assert.equal(employeeAssignmentDenial.payload.error.code, 'INSUFFICIENT_PERMISSIONS');
  await call(`/admin/bookings/${bookingId}/assignments`, {
    method: 'POST',
    token: adminToken,
    body: { employeeId: employee.id },
  });
  checkpoints.push('admin-dashboard-assignment');

  await call(`/employees/me/jobs/${bookingId}/acknowledge`, {
    method: 'POST',
    token: employeeToken,
  });
  for (const status of ['VISIT_SCHEDULED', 'EN_ROUTE', 'ARRIVED']) {
    await call(`/employees/me/jobs/${bookingId}/status/${status}`, {
      method: 'POST',
      token: employeeToken,
    });
  }
  const missingBeforePhoto = await call(
    `/employees/me/jobs/${bookingId}/status/SERVICE_STARTED`,
    { method: 'POST', token: employeeToken, expected: [400] },
  );
  assert.equal(missingBeforePhoto.payload.error.code, 'BEFORE_PHOTO_REQUIRED');
  const beforeUpload = await uploadImage(employeeToken, 'SERVICE_BEFORE');
  await call(`/employees/me/jobs/${bookingId}/photos`, {
    method: 'POST',
    token: employeeToken,
    body: {
      photoType: 'BEFORE',
      storageKey: beforeUpload.storageKey,
      caption: 'Before work',
    },
  });
  for (const status of ['SERVICE_STARTED', 'WORK_IN_PROGRESS']) {
    await call(`/employees/me/jobs/${bookingId}/status/${status}`, {
      method: 'POST',
      token: employeeToken,
    });
  }
  const additionalWorkSubtotalPaise = 25_000;
  const additionalWorkTaxPaise = 4_500;
  const additionalWorkTotalPaise = 29_500;
  const additionalWork = await call(
    `/employees/me/jobs/${bookingId}/additional-work`,
    {
      method: 'POST',
      token: employeeToken,
      body: {
        description: 'Replace damaged breaker and fit a safety enclosure.',
        items: [
          {
            description: 'Replacement breaker and safety enclosure',
            quantity: 2,
            unitPricePaise: 12_500,
            taxRateBps: 1_800,
          },
        ],
      },
    },
  );
  assert.equal(additionalWork.payload.data.subtotalPaise, additionalWorkSubtotalPaise);
  assert.equal(additionalWork.payload.data.taxPaise, additionalWorkTaxPaise);
  assert.equal(additionalWork.payload.data.totalPaise, additionalWorkTotalPaise);
  const approvedAdditionalWork = await call(
    `/bookings/${bookingId}/additional-work/${additionalWork.payload.data.id}/decision`,
    {
      method: 'POST',
      token: customerToken,
      body: { approved: true, reason: 'Proceed with the documented safety repair.' },
    },
  );
  assert.equal(approvedAdditionalWork.payload.data.status, 'APPROVED');
  const afterAdditionalWorkDecision = await call(`/bookings/${bookingId}`, {
    token: customerToken,
  });
  const decidedAdditionalWork = afterAdditionalWorkDecision.payload.data.additionalWork.find(
    (item) => item.id === additionalWork.payload.data.id,
  );
  assert.ok(decidedAdditionalWork);
  assert.equal(decidedAdditionalWork.approvals.length, 1);
  assert.equal(
    afterAdditionalWorkDecision.payload.data.additionalWorkPaise,
    additionalWorkTotalPaise,
  );
  assert.equal(
    afterAdditionalWorkDecision.payload.data.grandTotalPaise,
    booking.payload.data.grandTotalPaise + additionalWorkTotalPaise,
  );
  const historyCountAfterDecision =
    afterAdditionalWorkDecision.payload.data.statusHistory.length;
  const repeatedAdditionalWorkDecision = await call(
    `/bookings/${bookingId}/additional-work/${additionalWork.payload.data.id}/decision`,
    {
      method: 'POST',
      token: customerToken,
      body: { approved: true, reason: 'A replay must be a no-op.' },
    },
  );
  assert.equal(repeatedAdditionalWorkDecision.payload.data.status, 'APPROVED');
  const afterAdditionalWorkReplay = await call(`/bookings/${bookingId}`, {
    token: customerToken,
  });
  const replayedAdditionalWork = afterAdditionalWorkReplay.payload.data.additionalWork.find(
    (item) => item.id === additionalWork.payload.data.id,
  );
  assert.equal(replayedAdditionalWork.approvals.length, 1);
  assert.equal(
    afterAdditionalWorkReplay.payload.data.additionalWorkPaise,
    additionalWorkTotalPaise,
  );
  assert.equal(
    afterAdditionalWorkReplay.payload.data.grandTotalPaise,
    booking.payload.data.grandTotalPaise + additionalWorkTotalPaise,
  );
  assert.equal(
    afterAdditionalWorkReplay.payload.data.statusHistory.length,
    historyCountAfterDecision,
  );
  const oppositeAdditionalWorkReplay = await call(
    `/bookings/${bookingId}/additional-work/${additionalWork.payload.data.id}/decision`,
    {
      method: 'POST',
      token: customerToken,
      body: { approved: false, reason: 'A conflicting replay must fail.' },
      expected: [409],
    },
  );
  assert.equal(
    oppositeAdditionalWorkReplay.payload.error.code,
    'ADDITIONAL_WORK_ALREADY_DECIDED',
  );
  const afterAdditionalWorkConflict = await call(`/bookings/${bookingId}`, {
    token: customerToken,
  });
  const conflictedAdditionalWork = afterAdditionalWorkConflict.payload.data.additionalWork.find(
    (item) => item.id === additionalWork.payload.data.id,
  );
  assert.equal(conflictedAdditionalWork.approvals.length, 1);
  assert.equal(
    afterAdditionalWorkConflict.payload.data.grandTotalPaise,
    booking.payload.data.grandTotalPaise + additionalWorkTotalPaise,
  );
  const additionalWorkReplayProof = {
    id: additionalWork.payload.data.id,
    totalPaise: additionalWorkTotalPaise,
    approvalCountAfterReplay: replayedAdditionalWork.approvals.length,
    statusHistoryCountAfterDecision: historyCountAfterDecision,
    statusHistoryCountAfterReplay:
      afterAdditionalWorkReplay.payload.data.statusHistory.length,
    grandTotalPaiseAfterDecision:
      afterAdditionalWorkDecision.payload.data.grandTotalPaise,
    grandTotalPaiseAfterReplay:
      afterAdditionalWorkReplay.payload.data.grandTotalPaise,
    oppositeReplayStatus: oppositeAdditionalWorkReplay.status,
    oppositeReplayCode: oppositeAdditionalWorkReplay.payload.error.code,
  };
  const missingAfterPhoto = await call(
    `/employees/me/jobs/${bookingId}/status/SERVICE_COMPLETED_BY_EMPLOYEE`,
    { method: 'POST', token: employeeToken, expected: [400] },
  );
  assert.equal(missingAfterPhoto.payload.error.code, 'AFTER_PHOTO_REQUIRED');
  const afterUpload = await uploadImage(employeeToken, 'SERVICE_AFTER');
  await call(`/employees/me/jobs/${bookingId}/photos`, {
    method: 'POST',
    token: employeeToken,
    body: {
      photoType: 'AFTER',
      storageKey: afterUpload.storageKey,
      caption: 'After work',
    },
  });
  for (const status of [
    'SERVICE_COMPLETED_BY_EMPLOYEE',
    'CUSTOMER_CONFIRMATION_PENDING',
  ]) {
    await call(`/employees/me/jobs/${bookingId}/status/${status}`, {
      method: 'POST',
      token: employeeToken,
    });
  }
  await call(`/bookings/${bookingId}/status`, {
    method: 'POST',
    token: customerToken,
    body: { status: 'COMPLETED' },
  });
  const invoice = await call(`/bookings/${bookingId}/invoice`, {
    token: customerToken,
  });
  assert.equal(invoice.payload.data.status, 'PARTIALLY_PAID');
  assert.equal(invoice.payload.data.amountPaidPaise, booking.payload.data.grandTotalPaise);
  assert.equal(invoice.payload.data.outstandingPaise, additionalWorkTotalPaise);
  assert.equal(
    invoice.payload.data.subtotalPaise,
    booking.payload.data.subtotalPaise + additionalWorkSubtotalPaise,
  );
  assert.equal(invoice.payload.data.discountPaise, booking.payload.data.discountPaise);
  assert.equal(
    invoice.payload.data.taxPaise,
    booking.payload.data.taxPaise + additionalWorkTaxPaise,
  );
  assert.equal(
    invoice.payload.data.totalPaise,
    booking.payload.data.grandTotalPaise + additionalWorkTotalPaise,
  );
  const additionalWorkInvoiceLine = invoice.payload.data.lineItems.find(
    (item) =>
      item.source === 'ADDITIONAL_WORK' &&
      item.additionalWorkRequestId === additionalWork.payload.data.id,
  );
  assert.deepEqual(
    {
      description: additionalWorkInvoiceLine.description,
      quantity: additionalWorkInvoiceLine.quantity,
      unitPricePaise: additionalWorkInvoiceLine.unitPricePaise,
      lineSubtotalPaise: additionalWorkInvoiceLine.lineSubtotalPaise,
      lineTaxPaise: additionalWorkInvoiceLine.lineTaxPaise,
      lineTotalPaise: additionalWorkInvoiceLine.lineTotalPaise,
    },
    {
      description: 'Replacement breaker and safety enclosure',
      quantity: 2,
      unitPricePaise: 12_500,
      lineSubtotalPaise: additionalWorkSubtotalPaise,
      lineTaxPaise: additionalWorkTaxPaise,
      lineTotalPaise: additionalWorkTotalPaise,
    },
  );
  const invoiceAdditionalWorkProof = {
    status: invoice.payload.data.status,
    subtotalPaise: invoice.payload.data.subtotalPaise,
    discountPaise: invoice.payload.data.discountPaise,
    taxPaise: invoice.payload.data.taxPaise,
    totalPaise: invoice.payload.data.totalPaise,
    amountPaidPaise: invoice.payload.data.amountPaidPaise,
    outstandingPaise: invoice.payload.data.outstandingPaise,
    additionalWorkLine: {
      source: additionalWorkInvoiceLine.source,
      additionalWorkRequestId: additionalWorkInvoiceLine.additionalWorkRequestId,
      lineSubtotalPaise: additionalWorkInvoiceLine.lineSubtotalPaise,
      lineTaxPaise: additionalWorkInvoiceLine.lineTaxPaise,
      lineTotalPaise: additionalWorkInvoiceLine.lineTotalPaise,
    },
  };
  const [customerCompletedBooking, adminCompletedBooking] = await Promise.all([
    call(`/bookings/${bookingId}`, { token: customerToken }),
    call(`/admin/operations/bookings/${bookingId}`, { token: adminToken }),
  ]);
  assert.equal(customerCompletedBooking.payload.data.status, 'COMPLETED');
  assert.equal(adminCompletedBooking.payload.data.status, 'COMPLETED');
  assert.equal(adminCompletedBooking.payload.data.invoice.status, 'PARTIALLY_PAID');
  assert.equal(
    adminCompletedBooking.payload.data.invoice.totalPaise,
    booking.payload.data.grandTotalPaise + additionalWorkTotalPaise,
  );
  assert.ok(
    customerCompletedBooking.payload.data.statusHistory.some(
      (event) => event.toStatus === 'COMPLETED',
    ),
  );
  checkpoints.push('straight-book-assignment-denials-lifecycle-reflection');

  const review = await call(`/bookings/${bookingId}/review`, {
    method: 'POST',
    token: customerToken,
    body: {
      overallRating: 5,
      professionalismRating: 5,
      qualityRating: 5,
      punctualityRating: 4,
      reviewText: 'Verified by the isolated live workflow smoke.',
    },
  });
  assert.equal(review.payload.data.overallRating, 5);
  const savedReview = await call(`/bookings/${bookingId}/review`, {
    token: customerToken,
  });
  assert.equal(savedReview.payload.data.id, review.payload.data.id);
  await call(`/bookings/${bookingId}/review`, {
    method: 'POST',
    token: customerToken,
    body: { overallRating: 4 },
    expected: [409],
  });
  checkpoints.push('completed-booking-review-uniqueness');

  await call(`/admin/services/${electrician.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { basePricePaise: originalUnitPricePaise + 10_000 },
  });
  const historic = await call(`/bookings/${bookingId}`, { token: customerToken });
  assert.equal(historic.payload.data.items[0].unitPricePaise, originalUnitPricePaise);
  await call(`/admin/services/${electrician.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { basePricePaise: originalUnitPricePaise },
  });
  checkpoints.push('historic-price-snapshot');

  const customService = await call(
    '/services/custom-furniture-repair?pincode=570001',
  );
  const quoteUpload = await uploadImage(customerToken, 'QUOTE', {
    bytes: quotationFixture,
    mimeType: 'image/webp',
    filename: 'quotation-chair-damage-v2.webp',
  });
  const quoteAnswers = customService.payload.data.customFields
    .filter((field) => field.required)
    .map((field) => ({
      fieldId: field.id,
      value:
        field.fieldType === 'MULTIPLE_IMAGE_UPLOAD'
          ? [quoteUpload.storageKey]
          : 'The carved front chair leg is split and the seat rail is loose.',
    }));
  const quote = await call('/quotes', {
    method: 'POST',
    token: customerToken,
    body: {
      serviceId: customService.payload.data.id,
      addressId: address.payload.data.id,
      answers: quoteAnswers,
    },
  });
  const adminQuotes = await call('/admin/quotes?page=1&pageSize=20', { token: adminToken });
  assert.ok(adminQuotes.payload.data.some((item) => item.id === quote.payload.data.id));
  const adminInitialQuote = await call(`/quotes/${quote.payload.data.id}`, {
    token: adminToken,
  });
  const uploadedEvidence = adminInitialQuote.payload.data.media.find(
    (asset) =>
      asset.mimeType === 'image/webp' &&
      asset.sizeBytes === quotationFixture.length,
  );
  assert.ok(uploadedEvidence);
  const privateEvidence = await readPrivateMedia(
    adminToken,
    uploadedEvidence.contentUrl,
  );
  assert.equal(privateEvidence.response.headers.get('content-type'), 'image/webp');
  assert.equal(privateEvidence.response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(privateEvidence.bytes, quotationFixture);

  const outsiderToken = await login(
    outsiderMobile,
    'CUSTOMER',
    'REGISTRATION',
    'Unrelated Smoke Customer',
  );
  const quoteAccessDenial = await call(`/quotes/${quote.payload.data.id}`, {
    token: outsiderToken,
    expected: [403],
  });
  assert.equal(quoteAccessDenial.payload.error.code, 'FORBIDDEN');
  const mediaAccessDenial = await readPrivateMedia(
    outsiderToken,
    uploadedEvidence.contentUrl,
    404,
  );
  assert.equal(
    JSON.parse(mediaAccessDenial.bytes.toString()).error.code,
    'MEDIA_ASSET_NOT_FOUND',
  );
  checkpoints.push('quote-real-image-admin-byte-verification-and-denial');

  await call(`/quotes/${quote.payload.data.id}/review`, {
    method: 'POST',
    token: adminToken,
  });
  await call(`/quotes/${quote.payload.data.id}/request-information`, {
    method: 'POST',
    token: adminToken,
    body: {
      message: 'Please confirm whether the matching chair remains available for colour comparison.',
    },
  });
  await call(`/quotes/${quote.payload.data.id}/information`, {
    method: 'POST',
    token: customerToken,
    body: {
      message: 'Yes. The matching chair is available at the service address for stain matching.',
    },
  });
  const firstQuotation = await call(`/quotes/${quote.payload.data.id}/quotations`, {
    method: 'POST',
    token: adminToken,
    body: {
      items: [
        {
          description: 'Furniture repair labour and materials',
          quantity: 1,
          unitPricePaise: 125_000,
          taxRateBps: 1_800,
        },
      ],
      discountPaise: 5_000,
      terms: 'Includes approved repair work only.',
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
  });
  const revisionOneSnapshot = {
    revisionNumber: 1,
    subtotalPaise: 125_000,
    discountPaise: 5_000,
    taxPaise: 22_500,
    totalPaise: 142_500,
    itemUnitPricePaise: 125_000,
  };
  assert.deepEqual(
    {
      revisionNumber: firstQuotation.payload.data.currentRevision.revisionNumber,
      subtotalPaise: firstQuotation.payload.data.currentRevision.subtotalPaise,
      discountPaise: firstQuotation.payload.data.currentRevision.discountPaise,
      taxPaise: firstQuotation.payload.data.currentRevision.taxPaise,
      totalPaise: firstQuotation.payload.data.currentRevision.totalPaise,
      itemUnitPricePaise:
        firstQuotation.payload.data.currentRevision.items[0].unitPricePaise,
    },
    revisionOneSnapshot,
  );

  await call(`/quotes/${quote.payload.data.id}/request-information`, {
    method: 'POST',
    token: adminToken,
    body: {
      message: 'The first estimate excludes a replacement dowel. May we include hardwood reinforcement?',
    },
  });
  await call(`/quotes/${quote.payload.data.id}/information`, {
    method: 'POST',
    token: customerToken,
    body: {
      message: 'Please include hardwood reinforcement and keep the matching walnut stain.',
    },
  });
  const secondQuotation = await call(`/quotes/${quote.payload.data.id}/quotations`, {
    method: 'POST',
    token: adminToken,
    body: {
      items: [
        {
          description: 'Chair repair labour and finishing',
          quantity: 1,
          unitPricePaise: 135_000,
          taxRateBps: 1_800,
        },
        {
          description: 'Hardwood dowel and reinforcement materials',
          quantity: 2,
          unitPricePaise: 12_500,
          taxRateBps: 1_800,
        },
      ],
      discountPaise: 8_000,
      terms: 'Includes approved structural repair, reinforcement and matching stain.',
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
  });
  const revisionTwoSnapshot = {
    revisionNumber: 2,
    subtotalPaise: 160_000,
    discountPaise: 8_000,
    taxPaise: 28_800,
    totalPaise: 180_800,
  };
  assert.deepEqual(
    {
      revisionNumber: secondQuotation.payload.data.currentRevision.revisionNumber,
      subtotalPaise: secondQuotation.payload.data.currentRevision.subtotalPaise,
      discountPaise: secondQuotation.payload.data.currentRevision.discountPaise,
      taxPaise: secondQuotation.payload.data.currentRevision.taxPaise,
      totalPaise: secondQuotation.payload.data.currentRevision.totalPaise,
    },
    revisionTwoSnapshot,
  );

  const revisedQuote = await call(`/quotes/${quote.payload.data.id}`, {
    token: customerToken,
  });
  assert.deepEqual(
    revisedQuote.payload.data.messages.map((message) => message.actorType),
    ['SYSTEM_USER', 'CUSTOMER', 'SYSTEM_USER', 'CUSTOMER'],
  );
  const revisionsBeforeAcceptance = revisedQuote.payload.data.quotations[0].revisions;
  assert.equal(revisionsBeforeAcceptance.length, 2);
  const persistedRevisionOne = revisionsBeforeAcceptance.find(
    (revision) => revision.revisionNumber === 1,
  );
  assert.deepEqual(
    {
      revisionNumber: persistedRevisionOne.revisionNumber,
      subtotalPaise: persistedRevisionOne.subtotalPaise,
      discountPaise: persistedRevisionOne.discountPaise,
      taxPaise: persistedRevisionOne.taxPaise,
      totalPaise: persistedRevisionOne.totalPaise,
      itemUnitPricePaise: persistedRevisionOne.items[0].unitPricePaise,
    },
    revisionOneSnapshot,
  );
  const scheduledStart = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  const missingAcceptKey = await call(`/quotes/${quote.payload.data.id}/accept`, {
    method: 'POST',
    token: customerToken,
    body: { scheduledStart },
    expected: [400],
  });
  assert.equal(missingAcceptKey.payload.error.code, 'IDEMPOTENCY_KEY_REQUIRED');
  const quoteAcceptKey = `quote-accept-${runTag}`;
  const quoteBooking = await call(`/quotes/${quote.payload.data.id}/accept`, {
    method: 'POST',
    token: customerToken,
    headers: { 'idempotency-key': quoteAcceptKey },
    body: { scheduledStart },
  });
  assert.equal(quoteBooking.payload.data.source, 'QUOTATION');
  assert.equal(quoteBooking.payload.data.subtotalPaise, revisionTwoSnapshot.subtotalPaise);
  assert.equal(quoteBooking.payload.data.discountPaise, revisionTwoSnapshot.discountPaise);
  assert.equal(quoteBooking.payload.data.taxPaise, revisionTwoSnapshot.taxPaise);
  assert.equal(quoteBooking.payload.data.grandTotalPaise, revisionTwoSnapshot.totalPaise);
  assert.deepEqual(
    quoteBooking.payload.data.items.map((item) => item.unitPricePaise),
    [135_000, 12_500],
  );
  const quotePayment = quoteBooking.payload.data.payments[0];
  assert.equal(quotePayment.amountPaise, revisionTwoSnapshot.totalPaise);
  const repeatedQuoteBooking = await call(
    `/quotes/${quote.payload.data.id}/accept`,
    {
      method: 'POST',
      token: customerToken,
      headers: { 'idempotency-key': quoteAcceptKey },
      body: { scheduledStart },
    },
  );
  assert.equal(repeatedQuoteBooking.payload.data.id, quoteBooking.payload.data.id);
  await call(`/payments/${quotePayment.id}/development/capture`, {
    method: 'POST',
    token: customerToken,
    headers: { 'idempotency-key': `quote-capture-${runTag}` },
  });
  const quoteDetail = await call(`/quotes/${quote.payload.data.id}`, {
    token: customerToken,
  });
  assert.equal(quoteDetail.payload.data.status, 'ACCEPTED');
  assert.equal(quoteDetail.payload.data.serviceRequests.length, 1);
  assert.equal(
    quoteDetail.payload.data.serviceRequests[0].id,
    quoteBooking.payload.data.id,
  );
  const acceptedRevisionOne = quoteDetail.payload.data.quotations[0].revisions.find(
    (revision) => revision.revisionNumber === 1,
  );
  assert.equal(acceptedRevisionOne.totalPaise, revisionOneSnapshot.totalPaise);
  const postAcceptanceRevision = await call(
    `/quotes/${quote.payload.data.id}/quotations`,
    {
      method: 'POST',
      token: adminToken,
      body: {
        items: [
          {
            description: 'Forbidden later revision',
            quantity: 1,
            unitPricePaise: 1,
            taxRateBps: 0,
          },
        ],
        discountPaise: 0,
        terms: 'Must not be saved.',
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      expected: [400],
    },
  );
  assert.equal(postAcceptanceRevision.payload.error.code, 'QUOTE_NOT_EDITABLE');
  checkpoints.push('quote-two-revisions-idempotent-accept-immutable-paise');

  await call(`/admin/bookings/${quoteBooking.payload.data.id}/assignments`, {
    method: 'POST',
    token: adminToken,
    body: { employeeId: employee.id },
  });
  await call(`/employees/me/jobs/${quoteBooking.payload.data.id}/acknowledge`, {
    method: 'POST',
    token: employeeToken,
  });
  for (const status of ['VISIT_SCHEDULED', 'EN_ROUTE', 'ARRIVED']) {
    await call(
      `/employees/me/jobs/${quoteBooking.payload.data.id}/status/${status}`,
      { method: 'POST', token: employeeToken },
    );
  }
  const quoteBefore = await uploadImage(employeeToken, 'SERVICE_BEFORE');
  await call(`/employees/me/jobs/${quoteBooking.payload.data.id}/photos`, {
    method: 'POST',
    token: employeeToken,
    body: {
      photoType: 'BEFORE',
      storageKey: quoteBefore.storageKey,
      caption: 'Chair before approved quotation work',
    },
  });
  for (const status of ['SERVICE_STARTED', 'WORK_IN_PROGRESS']) {
    await call(
      `/employees/me/jobs/${quoteBooking.payload.data.id}/status/${status}`,
      { method: 'POST', token: employeeToken },
    );
  }
  const quoteAfter = await uploadImage(employeeToken, 'SERVICE_AFTER');
  await call(`/employees/me/jobs/${quoteBooking.payload.data.id}/photos`, {
    method: 'POST',
    token: employeeToken,
    body: {
      photoType: 'AFTER',
      storageKey: quoteAfter.storageKey,
      caption: 'Chair after approved quotation work',
    },
  });
  for (const status of [
    'SERVICE_COMPLETED_BY_EMPLOYEE',
    'CUSTOMER_CONFIRMATION_PENDING',
  ]) {
    await call(
      `/employees/me/jobs/${quoteBooking.payload.data.id}/status/${status}`,
      { method: 'POST', token: employeeToken },
    );
  }
  await call(`/bookings/${quoteBooking.payload.data.id}/status`, {
    method: 'POST',
    token: customerToken,
    body: { status: 'COMPLETED' },
  });
  const [customerCompletedQuoteBooking, adminCompletedQuoteBooking] =
    await Promise.all([
      call(`/bookings/${quoteBooking.payload.data.id}`, {
        token: customerToken,
      }),
      call(`/admin/operations/bookings/${quoteBooking.payload.data.id}`, {
        token: adminToken,
      }),
    ]);
  assert.equal(customerCompletedQuoteBooking.payload.data.status, 'COMPLETED');
  assert.equal(adminCompletedQuoteBooking.payload.data.status, 'COMPLETED');
  assert.equal(
    adminCompletedQuoteBooking.payload.data.grandTotalPaise,
    revisionTwoSnapshot.totalPaise,
  );
  assert.equal(
    adminCompletedQuoteBooking.payload.data.invoice.totalPaise,
    revisionTwoSnapshot.totalPaise,
  );
  assert.equal(adminCompletedQuoteBooking.payload.data.invoice.status, 'PAID');
  checkpoints.push('quote-booking-assignment-lifecycle-reflection');

  console.log(JSON.stringify({
    smoke: 'passed',
    checkpoints,
    count: checkpoints.length,
    records: {
      customerMobile,
      straightBooking: {
        id: booking.payload.data.id,
        reference: booking.payload.data.reference,
      },
      quoteRequest: {
        id: quote.payload.data.id,
        reference: quote.payload.data.reference,
        evidenceAssetId: uploadedEvidence.id,
      },
      quoteBooking: {
        id: quoteBooking.payload.data.id,
        reference: quoteBooking.payload.data.reference,
      },
    },
    proof: {
      employeeFilters: employeeFilterProof,
      additionalWorkReplay: additionalWorkReplayProof,
      completedInvoice: invoiceAdditionalWorkProof,
    },
  }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Unknown integration failure');
  process.exitCode = 1;
});
