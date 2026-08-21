import 'package:dio/dio.dart';

import '../config/api_config.dart';

const whyxRequestTimeout = Duration(seconds: 8);

Dio createWhyxDio({required String baseUrl}) {
  return Dio(
    BaseOptions(
      baseUrl: normalizeBaseUrl(baseUrl),
      connectTimeout: whyxRequestTimeout,
      receiveTimeout: whyxRequestTimeout,
      sendTimeout: whyxRequestTimeout,
      responseType: ResponseType.json,
      validateStatus: (_) => true,
      headers: const {
        'accept': 'application/json',
        'content-type': 'application/json',
      },
    ),
  );
}
