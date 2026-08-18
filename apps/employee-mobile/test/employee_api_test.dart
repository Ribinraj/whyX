import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:whyx_employee/employee_api.dart';

class MemoryTokenVault implements TokenVault {
  final values = <String, String>{};

  @override
  Future<void> delete(String key) async => values.remove(key);

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async => values[key] = value;
}

http.Response envelope(Object? data, {int status = 200}) => http.Response(
  jsonEncode({'success': status < 400, 'data': data, 'meta': {}}),
  status,
  headers: {'content-type': 'application/json'},
);

void main() {
  test(
    'expired access token refreshes before an authenticated request',
    () async {
      final vault = MemoryTokenVault()
        ..values['whyx.employee.access_token'] = 'expired-access'
        ..values['whyx.employee.refresh_token'] = 'refresh-one'
        ..values['whyx.employee.access_expiry_utc'] = DateTime.now()
            .toUtc()
            .subtract(const Duration(minutes: 1))
            .toIso8601String();
      var refreshCalls = 0;
      final client = MockClient((request) async {
        if (request.url.path.endsWith('/auth/refresh')) {
          refreshCalls += 1;
          return envelope({
            'accessToken': 'access-two',
            'refreshToken': 'refresh-two',
            'expiresInSeconds': 900,
          });
        }
        expect(request.headers['authorization'], 'Bearer access-two');
        return envelope(<Object>[]);
      });
      final session = EmployeeAuthSession(
        vault: vault,
        client: client,
        baseUrl: 'https://api.example.test/api/v1',
      );

      expect(await session.get('/employees/me/jobs'), isEmpty);
      expect(refreshCalls, 1);
      expect(vault.values['whyx.employee.refresh_token'], 'refresh-two');
    },
  );

  test('a token without expiry and refresh data is never trusted', () async {
    final vault = MemoryTokenVault()
      ..values['whyx.employee.access_token'] = 'arbitrary-stale-token';
    final session = EmployeeAuthSession(
      vault: vault,
      client: MockClient((_) async => envelope(null)),
      baseUrl: 'https://api.example.test/api/v1',
    );

    expect(session.get('/employees/me/jobs'), throwsA(isA<SessionExpired>()));
  });

  test('a rejected access token refreshes once and retries', () async {
    final vault = MemoryTokenVault()
      ..values['whyx.employee.access_token'] = 'access-one'
      ..values['whyx.employee.refresh_token'] = 'refresh-one'
      ..values['whyx.employee.access_expiry_utc'] = DateTime.now()
          .toUtc()
          .add(const Duration(minutes: 10))
          .toIso8601String();
    var jobCalls = 0;
    final client = MockClient((request) async {
      if (request.url.path.endsWith('/auth/refresh')) {
        return envelope({
          'accessToken': 'access-two',
          'refreshToken': 'refresh-two',
          'expiresInSeconds': 900,
        });
      }
      jobCalls += 1;
      if (jobCalls == 1) return envelope(null, status: 401);
      expect(request.headers['authorization'], 'Bearer access-two');
      return envelope(<Object>[]);
    });
    final session = EmployeeAuthSession(
      vault: vault,
      client: client,
      baseUrl: 'https://api.example.test/api/v1',
    );

    expect(await session.get('/employees/me/jobs'), isEmpty);
    expect(jobCalls, 2);
  });

  test(
    'normalizes a trailing slash in API_BASE_URL-style configuration',
    () async {
      final vault = MemoryTokenVault()
        ..values['whyx.employee.access_token'] = 'access-one'
        ..values['whyx.employee.refresh_token'] = 'refresh-one'
        ..values['whyx.employee.access_expiry_utc'] = DateTime.now()
            .toUtc()
            .add(const Duration(minutes: 10))
            .toIso8601String();
      final client = MockClient((request) async {
        expect(
          request.url.toString(),
          'https://api.example.test/api/v1/employees/me/jobs',
        );
        return envelope(<Object>[]);
      });
      final session = EmployeeAuthSession(
        vault: vault,
        client: client,
        baseUrl: 'https://api.example.test/api/v1/',
      );

      expect(await session.get('/employees/me/jobs'), isEmpty);
    },
  );

  test(
    'explains a non-WhyX 404 as an API endpoint configuration error',
    () async {
      final vault = MemoryTokenVault()
        ..values['whyx.employee.access_token'] = 'access-one'
        ..values['whyx.employee.refresh_token'] = 'refresh-one'
        ..values['whyx.employee.access_expiry_utc'] = DateTime.now()
            .toUtc()
            .add(const Duration(minutes: 10))
            .toIso8601String();
      final session = EmployeeAuthSession(
        vault: vault,
        client: MockClient(
          (_) async => http.Response(
            jsonEncode({'message': 'Route not found.'}),
            404,
            headers: {'content-type': 'application/json'},
          ),
        ),
        baseUrl: 'https://wrong-service.example.test/api/v1',
      );

      await expectLater(
        session.get('/employees/me/jobs'),
        throwsA(
          isA<ApiFailure>()
              .having(
                (failure) => failure.code,
                'code',
                'API_ENDPOINT_NOT_FOUND',
              )
              .having(
                (failure) => failure.message,
                'message',
                contains('API_BASE_URL'),
              ),
        ),
      );
    },
  );

  test('uploads one authenticated image with the required purpose', () async {
    final vault = MemoryTokenVault()
      ..values['whyx.employee.access_token'] = 'access-one'
      ..values['whyx.employee.refresh_token'] = 'refresh-one'
      ..values['whyx.employee.access_expiry_utc'] = DateTime.now()
          .toUtc()
          .add(const Duration(minutes: 10))
          .toIso8601String();
    final tempDirectory = await Directory.systemTemp.createTemp(
      'whyx-employee-media-test-',
    );
    final photo = File('${tempDirectory.path}/before.jpg');
    await photo.writeAsBytes([0xff, 0xd8, 0xff, 0xd9]);
    String? method;
    String? path;
    String? authorization;
    String? contentType;
    String? requestBody;
    final client = MockClient((request) async {
      method = request.method;
      path = request.url.path;
      authorization = request.headers['authorization'];
      contentType = request.headers['content-type'];
      requestBody = utf8.decode(request.bodyBytes, allowMalformed: true);
      return envelope({
        'storageKey': 'service-evidence/job-1/before.jpg',
        'purpose': 'SERVICE_BEFORE',
        'mediaType': 'IMAGE',
        'mimeType': 'image/jpeg',
        'extension': 'jpg',
        'sizeBytes': 4,
        'checksumSha256': 'checksum',
      });
    });
    final session = EmployeeAuthSession(
      vault: vault,
      client: client,
      baseUrl: 'https://api.example.test/api/v1',
    );

    try {
      final uploaded = await session.uploadMedia(
        filePath: photo.path,
        purpose: 'SERVICE_BEFORE',
      );
      expect(uploaded['storageKey'], 'service-evidence/job-1/before.jpg');
      expect(method, 'POST');
      expect(path, '/api/v1/media/uploads');
      expect(authorization, 'Bearer access-one');
      expect(contentType, startsWith('multipart/form-data'));
      expect(requestBody, contains('name="purpose"'));
      expect(requestBody, contains('SERVICE_BEFORE'));
      expect(requestBody, contains('name="file"'));
    } finally {
      await tempDirectory.delete(recursive: true);
    }
  });
}
