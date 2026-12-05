import { describe, expect, it } from 'vitest';
import {
  normalizeLoginInput,
  normalizeRegisterInput,
  validateLogin,
  validateRegister,
} from './validation';
import type { RegisterFormValues } from './validation';

function validRegistration(): RegisterFormValues {
  return {
    firstName: 'Иван',
    lastName: 'Петров',
    room: '314',
    login: 'student1',
    contactType: 'phone',
    contactValue: '+79991234567',
    password: 'password1',
    confirmPassword: 'password1',
  };
}

describe('validateLogin', () => {
  it('requires a login and a password', () => {
    expect(validateLogin({ login: '', password: '' })).toEqual({
      login: 'Введите логин.',
      password: 'Введите пароль.',
    });
  });

  it('rejects a login shorter than three characters', () => {
    expect(validateLogin({ login: 'ab', password: 'secret' })).toEqual({
      login: 'Логин: 3–20 символов, латиница, цифры и _.',
    });
  });

  it('rejects unsupported characters in the login', () => {
    expect(validateLogin({ login: 'bad-login', password: 'secret' }).login).toBe(
      'Логин: 3–20 символов, латиница, цифры и _.',
    );
  });

  it('accepts a valid login and trims whitespace first', () => {
    expect(validateLogin({ login: '  student_1  ', password: 'secret' })).toEqual({});
  });
});

describe('validateRegister', () => {
  it('accepts a fully valid registration', () => {
    expect(validateRegister(validRegistration())).toEqual({});
  });

  it('requires first and last names', () => {
    const values = validRegistration();
    values.firstName = '';
    values.lastName = '';

    const errors = validateRegister(values);

    expect(errors.firstName).toBe('Введите имя.');
    expect(errors.lastName).toBe('Введите фамилию.');
  });

  it('rejects names with digits', () => {
    const values = validRegistration();
    values.firstName = 'Иван2';

    expect(validateRegister(values).firstName).toBe('Имя: 2–50 букв, дефис или пробел.');
  });

  it('validates the room number', () => {
    const values = validRegistration();
    values.room = 'ABC';

    expect(validateRegister(values).room).toBe(
      'Комната: до 4 цифр и необязательная буква, например 314 или 12А.',
    );
  });

  it('accepts a room number with a letter', () => {
    const values = validRegistration();
    values.room = '12А';

    expect(validateRegister(values).room).toBeUndefined();
  });

  it('validates a phone contact', () => {
    const values = validRegistration();
    values.contactValue = '123';

    expect(validateRegister(values).contactValue).toBe('Телефон: 10–11 цифр, можно с +7.');
  });

  it('accepts an eleven digit phone that starts with 8', () => {
    const values = validRegistration();
    values.contactValue = '89991234567';

    expect(validateRegister(values).contactValue).toBeUndefined();
  });

  it('validates a telegram contact', () => {
    const values = validRegistration();
    values.contactType = 'telegram';
    values.contactValue = 'abc';

    expect(validateRegister(values).contactValue).toBe(
      'Telegram: 5–32 символа, латиница, цифры и _, можно с @.',
    );
  });

  it('accepts a telegram handle with @', () => {
    const values = validRegistration();
    values.contactType = 'telegram';
    values.contactValue = '@vanya_1';

    expect(validateRegister(values).contactValue).toBeUndefined();
  });

  it('rejects a VK value with spaces', () => {
    const values = validRegistration();
    values.contactType = 'vk';
    values.contactValue = 'vanya petrov';

    expect(validateRegister(values).contactValue).toBe(
      'VK: ссылка на профиль или короткое имя без пробелов.',
    );
  });

  it('accepts a VK profile link', () => {
    const values = validRegistration();
    values.contactType = 'vk';
    values.contactValue = 'https://vk.com/vanya';

    expect(validateRegister(values).contactValue).toBeUndefined();
  });

  it('rejects a link that does not point to VK', () => {
    const values = validRegistration();
    values.contactType = 'vk';
    values.contactValue = 'https://example.com/vanya';

    expect(validateRegister(values).contactValue).toBe(
      'VK: ссылка на профиль или короткое имя без пробелов.',
    );
  });

  it('validates the registration login', () => {
    const values = validRegistration();
    values.login = 'ab';

    expect(validateRegister(values).login).toBe('Логин: 3–20 символов, латиница, цифры и _.');
  });

  it('requires at least eight password characters', () => {
    const values = validRegistration();
    values.password = '1234567';
    values.confirmPassword = '1234567';

    expect(validateRegister(values).password).toBe('Пароль: минимум 8 символов.');
  });

  it('rejects a password longer than 72 characters', () => {
    const values = validRegistration();
    values.password = 'a'.repeat(73);
    values.confirmPassword = values.password;

    expect(validateRegister(values).password).toBe('Пароль: не больше 72 символов.');
  });

  it('requires the repeated password', () => {
    const values = validRegistration();
    values.confirmPassword = '';

    expect(validateRegister(values).confirmPassword).toBe('Повторите пароль.');
  });

  it('requires the repeated password to match', () => {
    const values = validRegistration();
    values.confirmPassword = 'different';

    expect(validateRegister(values).confirmPassword).toBe('Пароли не совпадают.');
  });
});

describe('normalizeLoginInput', () => {
  it('trims and lowercases the login', () => {
    expect(normalizeLoginInput({ login: '  Student_1  ', password: 'secret' })).toEqual({
      login: 'student_1',
      password: 'secret',
    });
  });
});

describe('normalizeRegisterInput', () => {
  it('trims and normalizes profile fields', () => {
    const values = validRegistration();
    values.firstName = '  Иван ';
    values.lastName = ' Петров ';
    values.room = '12а';
    values.login = ' Student_1 ';

    expect(normalizeRegisterInput(values)).toEqual({
      firstName: 'Иван',
      lastName: 'Петров',
      room: '12А',
      login: 'student_1',
      contactType: 'phone',
      contactValue: '+79991234567',
      password: 'password1',
    });
  });

  it('normalizes phone contacts to +7', () => {
    const values = validRegistration();
    values.contactValue = '89991234567';

    expect(normalizeRegisterInput(values).contactValue).toBe('+79991234567');

    values.contactValue = '9991234567';

    expect(normalizeRegisterInput(values).contactValue).toBe('+79991234567');
  });

  it('normalizes telegram contacts to a single @', () => {
    const values = validRegistration();
    values.contactType = 'telegram';
    values.contactValue = ' vanya_1 ';

    expect(normalizeRegisterInput(values).contactValue).toBe('@vanya_1');

    values.contactValue = '@vanya_1';

    expect(normalizeRegisterInput(values).contactValue).toBe('@vanya_1');
  });

  it('keeps VK contacts trimmed', () => {
    const values = validRegistration();
    values.contactType = 'vk';
    values.contactValue = '  vk.com/vanya  ';

    expect(normalizeRegisterInput(values).contactValue).toBe('vk.com/vanya');
  });
});
