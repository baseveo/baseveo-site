/**
 * Who publishes baseveo.com, as the legal notice and the privacy policy show it. French law (LCEN,
 * article 1-1) asks a publisher without a company for these details. When the company exists, replace
 * the two people with its name, form, capital, address and registration number.
 *
 * An empty value is not known yet: the pages show "[to complete]", and publisher.test.ts fails so that
 * they cannot be merged like that.
 */
export const publishers = [
  { name: 'Marc Forlacroix', address: '', phone: '' },
  { name: '', address: '', phone: '' },
];

/** Must exist as a mail redirection of baseveo.com. */
export const contact = 'contact@baseveo.com';

export const host = {
  name: 'OVH SAS',
  address: '2 rue Kellermann, 59100 Roubaix, France',
  registration: 'RCS Lille Métropole 424 761 419',
  phone: '+33 9 72 10 10 07',
  site: 'https://www.ovhcloud.com/',
} as const;

/** Date of the last change of either page. */
export const updated = 'January 1, 2027';

export const orMissing = (value: string) => value || '[to complete]';
