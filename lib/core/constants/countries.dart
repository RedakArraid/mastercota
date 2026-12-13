/// Pays supportés pour l'authentification WhatsApp et les contributions Wave.
class CountryDial {
  final String iso;
  final String name;
  final String flag;
  final String dial;
  final int nationalLength;
  final String placeholder;

  const CountryDial({
    required this.iso,
    required this.name,
    required this.flag,
    required this.dial,
    required this.nationalLength,
    required this.placeholder,
  });

  String e164(String national) => '$dial${national.replaceAll(RegExp(r'\D'), '')}';

  bool isValidNational(String national) {
    final digits = national.replaceAll(RegExp(r'\D'), '');
    return digits.length == nationalLength;
  }
}

class PaystackCountries {
  PaystackCountries._();

  static const String defaultIso = 'CI';

  static const List<CountryDial> all = [
    CountryDial(
      iso: 'CI',
      name: "Côte d'Ivoire",
      flag: '🇨🇮',
      dial: '+225',
      nationalLength: 10,
      placeholder: '0700000000',
    ),
    CountryDial(
      iso: 'SN',
      name: 'Sénégal',
      flag: '🇸🇳',
      dial: '+221',
      nationalLength: 9,
      placeholder: '771234567',
    ),
    CountryDial(
      iso: 'ML',
      name: 'Mali',
      flag: '🇲🇱',
      dial: '+223',
      nationalLength: 8,
      placeholder: '70123456',
    ),
    CountryDial(
      iso: 'BF',
      name: 'Burkina Faso',
      flag: '🇧🇫',
      dial: '+226',
      nationalLength: 8,
      placeholder: '70123456',
    ),
    CountryDial(
      iso: 'BJ',
      name: 'Bénin',
      flag: '🇧🇯',
      dial: '+229',
      nationalLength: 10,
      placeholder: '0197000000',
    ),
    CountryDial(
      iso: 'TG',
      name: 'Togo',
      flag: '🇹🇬',
      dial: '+228',
      nationalLength: 8,
      placeholder: '90123456',
    ),
    CountryDial(
      iso: 'NE',
      name: 'Niger',
      flag: '🇳🇪',
      dial: '+227',
      nationalLength: 8,
      placeholder: '90123456',
    ),
    CountryDial(
      iso: 'CM',
      name: 'Cameroun',
      flag: '🇨🇲',
      dial: '+237',
      nationalLength: 9,
      placeholder: '670123456',
    ),
    CountryDial(
      iso: 'GN',
      name: 'Guinée',
      flag: '🇬🇳',
      dial: '+224',
      nationalLength: 9,
      placeholder: '620123456',
    ),
    CountryDial(
      iso: 'GA',
      name: 'Gabon',
      flag: '🇬🇦',
      dial: '+241',
      nationalLength: 8,
      placeholder: '06123456',
    ),
    CountryDial(
      iso: 'FR',
      name: 'France',
      flag: '🇫🇷',
      dial: '+33',
      nationalLength: 9,
      placeholder: '612345678',
    ),
    CountryDial(
      iso: 'BE',
      name: 'Belgique',
      flag: '🇧🇪',
      dial: '+32',
      nationalLength: 9,
      placeholder: '470123456',
    ),
    CountryDial(
      iso: 'CH',
      name: 'Suisse',
      flag: '🇨🇭',
      dial: '+41',
      nationalLength: 9,
      placeholder: '791234567',
    ),
    CountryDial(
      iso: 'CA',
      name: 'Canada',
      flag: '🇨🇦',
      dial: '+1',
      nationalLength: 10,
      placeholder: '5141234567',
    ),
    CountryDial(
      iso: 'US',
      name: 'États-Unis',
      flag: '🇺🇸',
      dial: '+1',
      nationalLength: 10,
      placeholder: '2025550123',
    ),
    CountryDial(
      iso: 'GB',
      name: 'Royaume-Uni',
      flag: '🇬🇧',
      dial: '+44',
      nationalLength: 10,
      placeholder: '7700900077',
    ),
    CountryDial(
      iso: 'NG',
      name: 'Nigeria',
      flag: '🇳🇬',
      dial: '+234',
      nationalLength: 10,
      placeholder: '8012345678',
    ),
    CountryDial(
      iso: 'GH',
      name: 'Ghana',
      flag: '🇬🇭',
      dial: '+233',
      nationalLength: 9,
      placeholder: '241234567',
    ),
    CountryDial(
      iso: 'KE',
      name: 'Kenya',
      flag: '🇰🇪',
      dial: '+254',
      nationalLength: 9,
      placeholder: '712345678',
    ),
    CountryDial(
      iso: 'ZA',
      name: 'Afrique du Sud',
      flag: '🇿🇦',
      dial: '+27',
      nationalLength: 9,
      placeholder: '821234567',
    ),
    CountryDial(
      iso: 'EG',
      name: 'Égypte',
      flag: '🇪🇬',
      dial: '+20',
      nationalLength: 10,
      placeholder: '1001234567',
    ),
  ];

  static CountryDial byIso(String iso) =>
      all.firstWhere((c) => c.iso == iso, orElse: () => all.first);

  static CountryDial get defaultCountry => byIso(defaultIso);
}
