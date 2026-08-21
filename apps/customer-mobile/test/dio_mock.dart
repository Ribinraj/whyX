import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:http/http.dart' as http;

Dio dioForMockClient(http.Client client) {
  final dio = Dio();
  dio.httpClientAdapter = _MockHttpClientAdapter(client);
  dio.options.validateStatus = (_) => true;
  return dio;
}

class _MockHttpClientAdapter implements HttpClientAdapter {
  const _MockHttpClientAdapter(this.client);

  final http.Client client;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final request = http.Request(options.method, options.uri);
    request.headers.addAll(
      options.headers.map((key, value) => MapEntry(key, value.toString())),
    );

    if (requestStream != null) {
      final chunks = await requestStream.toList();
      request.bodyBytes = chunks.expand((chunk) => chunk).toList();
    }

    final response = await http.Response.fromStream(await client.send(request));
    return ResponseBody.fromBytes(
      response.bodyBytes,
      response.statusCode,
      headers: response.headers.map(
        (key, value) => MapEntry(key, <String>[value]),
      ),
      statusMessage: response.reasonPhrase,
    );
  }

  @override
  void close({bool force = false}) {
    client.close();
  }
}
