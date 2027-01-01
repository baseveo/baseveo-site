/**
 * Who publishes baseveo.com. The site sells nothing: its publishers are not professionals, and French
 * law (LCEN, article 1-1) then only asks for the details of the host. Before the site takes orders,
 * sign-ups or shows prices, the legal notice needs the full details of its publisher: the name, form,
 * capital, address, phone and registration number of the company, or the home addresses and phones of
 * these people. Keep those last ones out of this public repository.
 */
export const publishers = [
  { name: 'Marc Forlacroix', email: 'marc.forlacroix@gmail.com' },
  { name: 'Clément Faye', email: 'faye.clement01@gmail.com' },
];

export const host = {
  name: 'OVH SAS',
  address: '2 rue Kellermann, 59100 Roubaix, France',
  registration: 'RCS Lille Métropole 424 761 419',
  // From https://docs.ovhcloud.com/fr/guides/account-and-service-management/account-information/faq-support
  phone: '+33 9 72 10 10 07',
  email: 'abuse@ovh.net',
  site: 'https://www.ovhcloud.com/',
} as const;

/** The last change of either page. */
export const updated = new Date('2027-01-01');
