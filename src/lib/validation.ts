export interface ContactFields {
  name: string;
  email: string;
  phone: string;
  note: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}][\p{L}\s'.-]*$/u;
const PHONE_RE = /^\+?[\d\s/-]+$/;

export function validateName(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Zadajte meno a priezvisko.";
  if (v.length < 3) return "Meno musí mať aspoň 3 znaky.";
  if (v.length > 60) return "Meno môže mať najviac 60 znakov.";
  if (!NAME_RE.test(v)) return "Meno môže obsahovať len písmená, medzery a pomlčky.";
  if (!v.includes(" ")) return "Zadajte meno aj priezvisko.";
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Zadajte e-mailovú adresu.";
  if (v.length > 100 || !EMAIL_RE.test(v)) return "Zadajte platný e-mail, napr. jana@example.com.";
  return undefined;
}

export function validatePhone(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Zadajte telefónne číslo.";
  if (!PHONE_RE.test(v)) return "Telefón môže obsahovať len číslice, medzery a znak +.";
  const digits = v.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return "Telefónne číslo musí mať 9 až 15 číslic.";
  return undefined;
}

export function validateNote(value: string): string | undefined {
  if (value.length > 300) return "Poznámka môže mať najviac 300 znakov.";
  return undefined;
}

export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {
    name: validateName(fields.name),
    email: validateEmail(fields.email),
    phone: validatePhone(fields.phone),
    note: validateNote(fields.note),
  };
  (Object.keys(errors) as (keyof ContactFields)[]).forEach((k) => {
    if (!errors[k]) delete errors[k];
  });
  return errors;
}
