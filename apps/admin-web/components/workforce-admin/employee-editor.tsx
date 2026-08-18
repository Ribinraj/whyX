"use client";

import { useCallback, useEffect, useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { Archive, CirclePlus, Save, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { EditorBackLink, EditorError, EditorLoading, EditorSection, EditorTabs, InlineError } from "@/components/catalogue-admin/editor-shell";
import { Button, PageHeading, SelectField, StatusBadge, TextareaField, TextField, ToggleField } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { catalogueWorkforceApi, paiseToRupees, rupeesToPaise, type EmployeeDetailResponse, type SkillRecord } from "@/lib/catalogue-workforce-api";

type Tab = "profile" | "capabilities" | "skills" | "assignments";

function message(error: unknown): string {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The live workforce change could not be saved.";
}

function Choice({ checked, disabled, label, detail, onChange }: { checked: boolean; disabled?: boolean; label: string; detail?: string; onChange: (value: boolean) => void }) {
  return <label className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 transition ${checked ? "border-brand-300 bg-brand-50" : "border-slate-200 bg-white"} ${disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-slate-300"}`}><input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" /><span className="min-w-0"><span className="block text-sm font-semibold text-ink">{label}</span>{detail ? <span className="block text-xs leading-5 text-slate-500">{detail}</span> : null}</span></label>;
}

function Profile({ data, token, writable, onSaved }: { data: EmployeeDetailResponse; token: string; writable: boolean; onSaved: (value: EmployeeDetailResponse) => void }) {
  const employee = data.employee;
  const payout = employee.payoutRule;
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState({
    name: employee.systemUser.name,
    mobile: employee.systemUser.mobile,
    email: employee.systemUser.email ?? "",
    employeeCode: employee.employeeCode,
    employmentType: employee.employmentType,
    cityId: employee.cityId ?? "",
    pincodeId: employee.pincodeId ?? "",
    serviceRadiusKm: employee.serviceRadiusKm == null ? "" : String(employee.serviceRadiusKm),
    profileImage: employee.profileImage ?? "",
    joiningDate: employee.joiningDate?.slice(0, 10) ?? "",
    address: employee.address ?? "",
    notes: employee.notes ?? "",
    active: employee.active,
    available: employee.available,
    payoutType: payout?.type === "PERCENTAGE" || payout?.type === "FIXED_PER_JOB" ? payout.type : "NONE",
    payoutPercentage: payout?.percentageBps == null ? "" : String(payout.percentageBps / 100),
    payoutAmount: paiseToRupees(payout?.amountPaise),
  });

  function update(key: keyof typeof values, value: string | boolean) { setValues((current) => ({ ...current, [key]: value })); }
  const pincodes = data.options.pincodes.filter((pincode) => !values.cityId || pincode.cityId === values.cityId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!writable) return;
    setSaving(true); setError("");
    try {
      if (!values.name.trim() || !/^[6-9]\d{9}$/.test(values.mobile) || !values.employeeCode.trim()) throw new Error("Name, a valid 10-digit mobile number and employee code are required.");
      const radius = values.serviceRadiusKm.trim() ? Number(values.serviceRadiusKm) : null;
      if (radius !== null && (!Number.isInteger(radius) || radius < 0 || radius > 250)) throw new Error("Service radius must be a whole number from 0 to 250 km.");
      let payoutRule: Record<string, unknown> | null = null;
      if (values.payoutType === "PERCENTAGE") {
        const percentage = Number(values.payoutPercentage);
        if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) throw new Error("Payout percentage must be between 0 and 100.");
        payoutRule = { type: "PERCENTAGE", percentageBps: Math.round(percentage * 100) };
      } else if (values.payoutType === "FIXED_PER_JOB") {
        payoutRule = { type: "FIXED_PER_JOB", amountPaise: rupeesToPaise(values.payoutAmount) };
      }
      const saved = await catalogueWorkforceApi.updateEmployee(employee.id, {
        name: values.name.trim(), mobile: values.mobile, email: values.email.trim() || null,
        employeeCode: values.employeeCode.trim().toUpperCase(), employmentType: values.employmentType,
        cityId: values.cityId || null, pincodeId: values.pincodeId || null, serviceRadiusKm: radius,
        profileImage: values.profileImage.trim() || null, joiningDate: values.joiningDate || null,
        address: values.address.trim() || null, notes: values.notes.trim() || null,
        active: values.active, available: values.active && values.available, payoutRule,
      }, token);
      onSaved(saved);
      showToast({ title: "Professional profile saved", description: "Coverage, availability and payout settings came from the live API.", tone: "success" });
    } catch (cause) { setError(message(cause)); }
    finally { setSaving(false); }
  }

  return <form onSubmit={submit} className="space-y-6" noValidate>
    <EditorSection title="Identity and account" description="The mobile number is the professional's OTP sign-in identifier."><div className="grid gap-4 sm:grid-cols-2"><TextField id="employee-name" label="Full name / team" value={values.name} disabled={!writable} onChange={(event) => update("name", event.target.value)} required /><TextField id="employee-mobile" label="Mobile number" type="tel" inputMode="numeric" value={values.mobile} disabled={!writable} onChange={(event) => update("mobile", event.target.value.replace(/\D/g, "").slice(0, 10))} required /><TextField id="employee-email" label="Email address" type="email" value={values.email} disabled={!writable} onChange={(event) => update("email", event.target.value)} /><TextField id="employee-code" label="Employee code" value={values.employeeCode} disabled={!writable} onChange={(event) => update("employeeCode", event.target.value)} required /><SelectField id="employment-type" label="Employment type" value={values.employmentType} disabled={!writable} onChange={(event) => update("employmentType", event.target.value)} options={[{ label: "In-house", value: "IN_HOUSE" }, { label: "Third-party", value: "THIRD_PARTY" }]} /><TextField id="joining-date" label="Joining date" type="date" value={values.joiningDate} disabled={!writable} onChange={(event) => update("joiningDate", event.target.value)} /><div className="sm:col-span-2"><TextField id="profile-image" label="Existing profile image URL / asset path" value={values.profileImage} disabled={!writable} onChange={(event) => update("profileImage", event.target.value)} /></div><ToggleField id="employee-active" label="Active workforce account" checked={values.active} onChange={writable ? (value) => update("active", value) : () => undefined} help="Disabling blocks account access and new assignment availability without deleting history." /><ToggleField id="employee-available" label="Available for assignment" checked={values.active && values.available} onChange={writable && values.active ? (value) => update("available", value) : () => undefined} help="Availability is still validated server-side during assignment." /></div></EditorSection>
    <EditorSection title="Coverage" description="Pincode coverage takes precedence, while the radius records the operational reach."><div className="grid gap-4 sm:grid-cols-2"><SelectField id="coverage-city" label="Primary city" placeholder="No city selected" value={values.cityId} disabled={!writable} onChange={(event) => { update("cityId", event.target.value); setValues((current) => ({ ...current, cityId: event.target.value, pincodeId: current.pincodeId && data.options.pincodes.some((pin) => pin.id === current.pincodeId && pin.cityId === event.target.value) ? current.pincodeId : "" })); }} options={data.options.cities.map((city) => ({ label: `${city.name}, ${city.state.name}`, value: city.id }))} /><SelectField id="coverage-pincode" label="Primary pincode" placeholder="City-wide coverage" value={values.pincodeId} disabled={!writable} onChange={(event) => update("pincodeId", event.target.value)} options={pincodes.map((pincode) => ({ label: `${pincode.code}${pincode.locality ? ` · ${pincode.locality}` : ""}`, value: pincode.id }))} /><TextField id="service-radius" label="Service radius (km)" type="number" min={0} max={250} step={1} value={values.serviceRadiusKm} disabled={!writable} onChange={(event) => update("serviceRadiusKm", event.target.value)} /><div className="sm:col-span-2"><TextareaField id="employee-address" label="Operational address" value={values.address} disabled={!writable} onChange={(event) => update("address", event.target.value)} /></div></div></EditorSection>
    <EditorSection title="Payout rule" description="Commercial values are saved as integer paise or percentage basis points."><div className="grid gap-4 sm:grid-cols-2"><SelectField id="payout-type" label="Payout model" value={values.payoutType} disabled={!writable} onChange={(event) => update("payoutType", event.target.value)} options={[{ label: "No configured rule", value: "NONE" }, { label: "Percentage of job", value: "PERCENTAGE" }, { label: "Fixed amount per job", value: "FIXED_PER_JOB" }]} />{values.payoutType === "PERCENTAGE" ? <TextField id="payout-percentage" label="Payout percentage (%)" type="number" min={0} max={100} step="0.01" value={values.payoutPercentage} disabled={!writable} onChange={(event) => update("payoutPercentage", event.target.value)} required /> : null}{values.payoutType === "FIXED_PER_JOB" ? <TextField id="payout-amount" label="Fixed payout (₹)" type="number" min={0} step="0.01" value={values.payoutAmount} disabled={!writable} onChange={(event) => update("payoutAmount", event.target.value)} required /> : null}<div className="sm:col-span-2"><TextareaField id="employee-notes" label="Internal workforce notes" value={values.notes} disabled={!writable} onChange={(event) => update("notes", event.target.value)} /></div></div></EditorSection>
    <InlineError message={error} />{writable ? <div className="sticky bottom-4 z-10 flex justify-end"><Button type="submit" loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />}>Save professional</Button></div> : null}
  </form>;
}

function Capabilities({ data, token, writable, onSaved }: { data: EmployeeDetailResponse; token: string; writable: boolean; onSaved: (value: EmployeeDetailResponse) => void }) {
  const [skillIds, setSkillIds] = useState(data.employee.skills.map((mapping) => mapping.skillId));
  const [serviceIds, setServiceIds] = useState(data.employee.services.map((mapping) => mapping.serviceId));
  const [query, setQuery] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const { showToast } = useToast();
  const services = useMemo(() => data.options.services.filter((service) => !query.trim() || `${service.name} ${service.code ?? ""} ${service.category.name}`.toLowerCase().includes(query.trim().toLowerCase())), [data, query]);
  function toggle(setter: Dispatch<SetStateAction<string[]>>, id: string, checked: boolean) { setter((current) => checked ? [...new Set([...current, id])] : current.filter((value) => value !== id)); }
  async function save() { setSaving(true); setError(""); try { const saved = await catalogueWorkforceApi.updateEmployeeMappings(data.employee.id, { skillIds, serviceIds }, token); onSaved(saved); showToast({ title: "Capabilities saved", description: "Skills and qualified services are now live for assignment checks.", tone: "success" }); } catch (cause) { setError(message(cause)); } finally { setSaving(false); } }
  return <div className="space-y-6"><EditorSection title="Skill mapping" description="Only active skills can be newly assigned; archived selections can be removed."><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.options.skills.length ? data.options.skills.map((skill) => { const checked = skillIds.includes(skill.id); return <Choice key={skill.id} checked={checked} disabled={!writable || (!skill.active && !checked)} label={skill.name} detail={`${skill.description || "No description"}${skill.active ? "" : " · inactive"}`} onChange={(value) => toggle(setSkillIds, skill.id, value)} />; }) : <p className="text-sm text-slate-600">No skills exist. Create one in the Skills registry tab.</p>}</div></EditorSection><EditorSection title="Qualified service mapping" description="Assignments require this professional to cover every booked service." actions={<div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" aria-hidden="true" /><input aria-label="Search qualified services" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search live services" className="min-h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" /></div>}><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{services.map((service) => { const checked = serviceIds.includes(service.id); return <Choice key={service.id} checked={checked} disabled={!writable || (!service.active && !checked)} label={service.name} detail={`${service.category.name} · ${service.code ?? "No code"}${service.active ? "" : " · inactive"}`} onChange={(value) => toggle(setServiceIds, service.id, value)} />; })}</div></EditorSection><InlineError message={error} />{writable ? <div className="flex justify-end"><Button loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />} onClick={() => void save()}>Save capability mappings</Button></div> : null}</div>;
}

function SkillForm({ skill, token, close, refresh }: { skill?: SkillRecord; token: string; close: () => void; refresh: () => Promise<void> }) {
  const [name, setName] = useState(skill?.name ?? ""); const [description, setDescription] = useState(skill?.description ?? ""); const [active, setActive] = useState(skill?.active ?? true); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  async function submit(event: FormEvent) { event.preventDefault(); setSaving(true); setError(""); try { const input = { name: name.trim(), description: description.trim(), active }; if (!input.name) throw new Error("Skill name is required."); if (skill) await catalogueWorkforceApi.updateSkill(skill.id, input, token); else await catalogueWorkforceApi.createSkill(input, token); close(); await refresh(); } catch (cause) { setError(message(cause)); } finally { setSaving(false); } }
  return <form onSubmit={submit} className="space-y-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-4"><div className="grid gap-4 sm:grid-cols-2"><TextField id="skill-name" label="Skill name" value={name} onChange={(event) => setName(event.target.value)} required /><TextField id="skill-description" label="Description" value={description} onChange={(event) => setDescription(event.target.value)} /><div className="sm:col-span-2"><ToggleField id="skill-active" label="Active skill" checked={active} onChange={setActive} /></div></div><InlineError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" loading={saving}>Save skill</Button></div></form>;
}

function SkillsRegistry({ data, token, writable, refresh }: { data: EmployeeDetailResponse; token: string; writable: boolean; refresh: () => Promise<void> }) {
  const [editor, setEditor] = useState<SkillRecord | "new" | null>(null); const [busy, setBusy] = useState(""); const [error, setError] = useState("");
  async function archive(skill: SkillRecord) { setBusy(skill.id); setError(""); try { await catalogueWorkforceApi.archiveSkill(skill.id, token); await refresh(); } catch (cause) { setError(message(cause)); } finally { setBusy(""); } }
  return <EditorSection title="Workforce skill registry" description="Shared skill records are live across all professionals. Archiving preserves existing mappings and audit history." actions={writable ? <Button size="sm" icon={<CirclePlus className="h-4 w-4" aria-hidden="true" />} onClick={() => setEditor("new")}>Add skill</Button> : undefined}><div className="space-y-4"><InlineError message={error} />{editor ? <SkillForm key={editor === "new" ? "new" : editor.id} skill={editor === "new" ? undefined : editor} token={token} close={() => setEditor(null)} refresh={refresh} /> : null}<div className="grid gap-3 sm:grid-cols-2">{data.options.skills.map((skill) => <div key={skill.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><div className="flex flex-wrap items-center gap-2"><p className="font-bold text-ink">{skill.name}</p><StatusBadge status={skill.active ? "ACTIVE" : "INACTIVE"} /></div><p className="mt-1 text-sm leading-5 text-slate-600">{skill.description || "No description"}</p></div>{writable ? <div className="flex shrink-0 gap-1"><Button size="sm" variant="ghost" onClick={() => setEditor(skill)}>Edit</Button><Button size="sm" variant="ghost" loading={busy === skill.id} icon={<Archive className="h-4 w-4" aria-hidden="true" />} onClick={() => void archive(skill)}>Archive</Button></div> : null}</div>)}</div></div></EditorSection>;
}

const schedule = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function AssignmentHistory({ data }: { data: EmployeeDetailResponse }) {
  return <EditorSection title="Assignment history" description="The 50 most recent assignments are authoritative and retained for operational audit.">{data.employee.assignments.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No assignment history for this professional.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="border-b border-slate-200">{["Booking", "Schedule (IST)", "Assignment", "Booking status", "Value"].map((label) => <th key={label} className="px-3 py-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">{label}</th>)}</tr></thead><tbody>{data.employee.assignments.map((assignment) => <tr key={assignment.id} className="border-b border-slate-100 text-sm"><td className="px-3 py-4"><p className="font-mono font-bold text-ink">{assignment.serviceRequest.reference}</p>{assignment.reason ? <p className="mt-1 max-w-xs text-xs text-slate-500">{assignment.reason}</p> : null}</td><td className="px-3 py-4 whitespace-nowrap text-slate-700">{schedule.format(new Date(assignment.serviceRequest.scheduledStart))}</td><td className="px-3 py-4"><StatusBadge status={assignment.status} /></td><td className="px-3 py-4"><StatusBadge status={assignment.serviceRequest.status} /></td><td className="px-3 py-4 whitespace-nowrap font-semibold text-ink">₹{(assignment.serviceRequest.grandTotalPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td></tr>)}</tbody></table></div>}</EditorSection>;
}

export function EmployeeEditor({ employeeId }: { employeeId: string }) {
  const { session, can } = useAuth();
  const [data, setData] = useState<EmployeeDetailResponse | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [attempt, setAttempt] = useState(0); const [tab, setTab] = useState<Tab>("profile");
  const load = useCallback(async () => { if (!session) return; setLoading(true); setError(""); try { setData(await catalogueWorkforceApi.employee(employeeId, session.accessToken)); } catch (cause) { setData(null); setError(message(cause)); } finally { setLoading(false); } }, [employeeId, session]);
  useEffect(() => { void load(); }, [attempt, load]);
  const tabs = useMemo<Array<{ id: Tab; label: string }>>(() => [{ id: "profile", label: "Profile & payout" }, { id: "capabilities", label: "Skills & services" }, { id: "skills", label: "Skills registry" }, { id: "assignments", label: "Assignment history" }], []);
  if (!can("workforce.read")) return <EditorError message="Your current role cannot view workforce records." onRetry={() => undefined} />;
  if (loading) return <EditorLoading label="Loading professional details" />;
  if (!data || error) return <div className="space-y-4"><EditorBackLink href="/workforce">Back to workforce</EditorBackLink><EditorError message={error || "The employee response was empty."} onRetry={() => setAttempt((value) => value + 1)} /></div>;
  const employee = data.employee; const writable = can("workforce.write");
  return <div className="space-y-6"><EditorBackLink href="/workforce">Back to workforce</EditorBackLink><PageHeading eyebrow="Workforce / Professional detail" title={employee.systemUser.name} description={`${employee.employeeCode} · ${employee.systemUser.mobile}`} actions={<div className="flex flex-wrap items-center gap-2"><StatusBadge status={employee.employmentType} /><StatusBadge status={employee.active ? "ACTIVE" : "INACTIVE"} /><StatusBadge status={employee.available ? "AVAILABLE" : "OFF_DUTY"} /></div>} /><div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p>Coverage and qualification mappings are checked again by the API when a booking is assigned. This screen never fabricates availability or job history.</p></div><EditorTabs tabs={tabs} active={tab} onChange={setTab} />{tab === "profile" ? <Profile key={`${employee.id}-${employee.systemUser.mobile}-${employee.available}`} data={data} token={session!.accessToken} writable={writable} onSaved={setData} /> : null}{tab === "capabilities" ? <Capabilities key={`${employee.id}-${employee.skills.length}-${employee.services.length}`} data={data} token={session!.accessToken} writable={writable} onSaved={setData} /> : null}{tab === "skills" ? <SkillsRegistry data={data} token={session!.accessToken} writable={writable} refresh={load} /> : null}{tab === "assignments" ? <AssignmentHistory data={data} /> : null}</div>;
}
