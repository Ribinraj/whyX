import 'dart:io';

const _legacyCustomerApiBaseUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: '',
);

const _configuredCustomerApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: _legacyCustomerApiBaseUrl,
);

String get whyxApiBaseUrl {
  final configured = _configuredCustomerApiBaseUrl.trim();
  if (configured.isNotEmpty) return configured;
  if (Platform.isAndroid) return 'http://10.0.2.2:4000/api/v1';
  return 'http://127.0.0.1:4000/api/v1';
}

String normalizeBaseUrl(String value) {
  final normalized = value.trim().replaceFirst(RegExp(r'/+$'), '');
  if (normalized.isEmpty) {
    throw ArgumentError.value(value, 'baseUrl', 'API base URL cannot be empty');
  }
  return normalized;
}

String resolveApiBaseUrl([String? first, String? second, String? third]) {
  for (final value in [first, second, third]) {
    final normalized = value?.trim();
    if (normalized != null && normalized.isNotEmpty) {
      return normalizeBaseUrl(normalized);
    }
  }
  return normalizeBaseUrl(whyxApiBaseUrl);
}
