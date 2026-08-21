import 'package:flutter/foundation.dart';

import '../../core/error/api_failure.dart';

@immutable
class SavedAddress {
  const SavedAddress({
    required this.id,
    required this.label,
    required this.recipientName,
    required this.mobile,
    required this.houseBuilding,
    required this.locality,
    required this.city,
    required this.state,
    required this.pincode,
    required this.isDefault,
    this.customerId,
    this.street,
    this.landmark,
    this.latitude,
    this.longitude,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String? customerId;
  final String label;
  final String recipientName;
  final String mobile;
  final String houseBuilding;
  final String? street;
  final String? landmark;
  final String locality;
  final String city;
  final String state;
  final String pincode;
  final double? latitude;
  final double? longitude;
  final bool isDefault;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  String get addressLine {
    final parts = <String>[
      houseBuilding,
      if (street?.isNotEmpty == true) street!,
      locality,
    ];
    return parts.join(', ');
  }

  String get cityLine => '$city, $state · $pincode';

  SavedAddress copyWith({
    String? id,
    String? customerId,
    String? label,
    String? recipientName,
    String? mobile,
    String? houseBuilding,
    String? street,
    String? landmark,
    String? locality,
    String? city,
    String? state,
    String? pincode,
    double? latitude,
    double? longitude,
    bool? isDefault,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) => SavedAddress(
    id: id ?? this.id,
    customerId: customerId ?? this.customerId,
    label: label ?? this.label,
    recipientName: recipientName ?? this.recipientName,
    mobile: mobile ?? this.mobile,
    houseBuilding: houseBuilding ?? this.houseBuilding,
    street: street ?? this.street,
    landmark: landmark ?? this.landmark,
    locality: locality ?? this.locality,
    city: city ?? this.city,
    state: state ?? this.state,
    pincode: pincode ?? this.pincode,
    latitude: latitude ?? this.latitude,
    longitude: longitude ?? this.longitude,
    isDefault: isDefault ?? this.isDefault,
    createdAt: createdAt ?? this.createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  factory SavedAddress.fromJson(Object? value) {
    if (value is! Map<String, dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX returned an unexpected saved address.',
      );
    }

    String requiredString(String key) {
      final result = value[key]?.toString().trim() ?? '';
      if (result.isEmpty) {
        throw const ApiFailure(
          code: 'INVALID_ADDRESS_RESPONSE',
          message: 'WhyX returned an incomplete saved address.',
        );
      }
      return result;
    }

    String? optionalString(String key) {
      final result = value[key]?.toString().trim();
      return result == null || result.isEmpty ? null : result;
    }

    double? optionalDouble(String key) {
      final raw = value[key];
      return raw is num
          ? raw.toDouble()
          : double.tryParse(raw?.toString() ?? '');
    }

    return SavedAddress(
      id: requiredString('id'),
      customerId: optionalString('customerId'),
      label: requiredString('label'),
      recipientName: requiredString('recipientName'),
      mobile: requiredString('mobile'),
      houseBuilding: requiredString('houseBuilding'),
      street: optionalString('street'),
      landmark: optionalString('landmark'),
      locality: requiredString('locality'),
      city: requiredString('city'),
      state: requiredString('state'),
      pincode: requiredString('pincode'),
      latitude: optionalDouble('latitude'),
      longitude: optionalDouble('longitude'),
      isDefault: value['isDefault'] == true,
      createdAt: DateTime.tryParse(
        value['createdAt']?.toString() ?? '',
      )?.toUtc(),
      updatedAt: DateTime.tryParse(
        value['updatedAt']?.toString() ?? '',
      )?.toUtc(),
    );
  }
}
