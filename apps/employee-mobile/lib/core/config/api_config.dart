import 'dart:io';

const _legacyEmployeeApiBaseUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: '',
);

const _configuredEmployeeApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: _legacyEmployeeApiBaseUrl,
);

String get employeeApiBaseUrl {
  final configured = _configuredEmployeeApiBaseUrl.trim();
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
