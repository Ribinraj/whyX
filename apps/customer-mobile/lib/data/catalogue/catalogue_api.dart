part of '../../presentation/app/customer_app.dart';

class CatalogueApi {
  CatalogueApi(this.api);

  final WhyxApi api;

  static const fallbackCategories = [
    ServiceCategory(
      name: 'Home Cleaning',
      slug: 'home-cleaning',
      description:
          'Deep cleaning for homes, kitchens, bathrooms and upholstery.',
      image: 'assets/services/home-cleaning.webp',
      priceLabel: 'Packages from ₹699',
    ),
    ServiceCategory(
      name: 'Plumbing',
      slug: 'plumbing',
      description: 'Leaks, fixtures, blockages and everyday plumbing repairs.',
      image: 'assets/services/plumbing.webp',
      priceLabel: 'Visits from ₹199',
    ),
    ServiceCategory(
      name: 'Electrical Services',
      slug: 'electrical',
      description:
          'Switches, fans, lights, circuits and safe electrical diagnostics.',
      image: 'assets/services/electrical-services.webp',
      priceLabel: 'Visits from ₹199',
    ),
    ServiceCategory(
      name: 'Furniture Repairs',
      slug: 'furniture-repair',
      description:
          'Condition-led repairs for chairs, tables, cabinets and custom furniture.',
      image: 'assets/services/furniture-repairs.webp',
      priceLabel: 'Browse live services',
    ),
    ServiceCategory(
      name: 'Home Appliance Repairs',
      slug: 'appliance-repair',
      description:
          'Diagnosis and repair support for major household appliances.',
      image: 'assets/services/home-appliance-repairs.webp',
      priceLabel: 'Diagnosis from ₹249',
    ),
  ];

  Future<CatalogueAvailability> categories(
    ResolvedLocation requestedLocation,
  ) async {
    final pincode = requestedLocation.pincode.trim();
    if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pincode)) {
      throw const ApiFailure(
        code: 'INVALID_PINCODE',
        message: 'Enter a valid 6-digit Indian pincode.',
      );
    }
    final serviceability = await api.get(
      '/locations/pincodes/${Uri.encodeComponent(pincode)}/serviceability',
    );
    if (serviceability is! Map<String, dynamic> ||
        serviceability['serviceable'] is! bool) {
      throw const ApiFailure(
        code: 'INVALID_SERVICEABILITY_RESPONSE',
        message: 'WhyX could not verify serviceability for this pincode.',
      );
    }
    final cityData = serviceability['city'];
    final cityMap = cityData is Map<String, dynamic>
        ? cityData
        : const <String, dynamic>{};
    final city = cityMap['name']?.toString().trim() ?? requestedLocation.city;
    final locality = serviceability['locality']?.toString().trim() ?? '';
    final normalizedLabel = requestedLocation.latitude != null
        ? requestedLocation.label
        : [
            locality,
            city,
            pincode,
          ].where((value) => value.isNotEmpty).join(', ');
    final location = ResolvedLocation(
      label: normalizedLabel.isEmpty ? 'Pincode $pincode' : normalizedLabel,
      city: city,
      pincode: pincode,
      latitude: requestedLocation.latitude,
      longitude: requestedLocation.longitude,
      deviceLocation: requestedLocation.deviceLocation,
    );
    if (serviceability['serviceable'] != true) {
      return CatalogueAvailability(location: location, categories: const []);
    }

    final raw = await api.get('/categories', query: {'pincode': pincode});
    if (raw is! List<dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_CATALOGUE_RESPONSE',
        message: 'WhyX returned an unexpected catalogue response.',
      );
    }
    final categories = raw
        .whereType<Map<String, dynamic>>()
        .map((map) {
          final slug = map['slug']?.toString() ?? '';
          final fallback = fallbackCategories
              .where((category) => category.slug == slug)
              .firstOrNull;
          return ServiceCategory(
            name: map['name']?.toString() ?? fallback?.name ?? 'Service',
            slug: slug,
            description:
                map['shortDescription']?.toString() ??
                map['description']?.toString() ??
                fallback?.description ??
                '',
            image: fallback?.image ?? 'assets/services/home-cleaning.webp',
            priceLabel: fallback?.priceLabel ?? 'View services',
          );
        })
        .where((category) => category.slug.isNotEmpty)
        .toList(growable: false);
    return CatalogueAvailability(location: location, categories: categories);
  }
}

class CatalogueAvailability {
  const CatalogueAvailability({
    required this.location,
    required this.categories,
  });

  final ResolvedLocation location;
  final List<ServiceCategory> categories;
}

class LocationSuggestion {
  const LocationSuggestion({
    required this.placeId,
    required this.label,
    required this.primaryText,
    this.secondaryText,
  });

  final String placeId;
  final String label;
  final String primaryText;
  final String? secondaryText;

  factory LocationSuggestion.fromApi(Map<String, dynamic> raw) {
    final label = raw['label']?.toString().trim() ?? '';
    return LocationSuggestion(
      placeId: raw['placeId']?.toString().trim() ?? '',
      label: label,
      primaryText: raw['primaryText']?.toString().trim().isNotEmpty == true
          ? raw['primaryText'].toString().trim()
          : label,
      secondaryText: raw['secondaryText']?.toString().trim().isNotEmpty == true
          ? raw['secondaryText'].toString().trim()
          : null,
    );
  }
}

class ServiceCategory {
  const ServiceCategory({
    required this.name,
    required this.slug,
    required this.description,
    required this.image,
    required this.priceLabel,
  });
  final String name;
  final String slug;
  final String description;
  final String image;
  final String priceLabel;
}

class ResolvedLocation {
  const ResolvedLocation({
    required this.label,
    required this.city,
    required this.pincode,
    this.latitude,
    this.longitude,
    this.deviceLocation = false,
  });
  final String label;
  final String city;
  final String pincode;
  final double? latitude;
  final double? longitude;
  final bool deviceLocation;
}

double? _asDouble(Object? value) {
  if (value is num) return value.toDouble();
  return double.tryParse(value?.toString() ?? '');
}
