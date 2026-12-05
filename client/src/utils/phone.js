// Phone fields accept only digits and the usual separators: + ( ) - and spaces. Letters are dropped as you type.
export const cleanPhoneInput = (value) => String(value ?? '').replace(/[^0-9+() -]/g, '');

// Props for every phone <Input>: numeric keypad on phones, autofill, and a hint about the country code
export const phoneInputProps = {
  type: 'tel',
  inputMode: 'tel',
  autoComplete: 'tel',
  placeholder: 'e.g. +1 416 555 0100',
};
