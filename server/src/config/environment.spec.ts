import { validateEnvironment } from './environment';

describe('Environment configuration', () => {
  it('uses development defaults without depending on the current shell', () => {
    expect(validateEnvironment({})).toEqual({
      PORT: 3001,
      CORS_ORIGIN: 'http://localhost:4200',
      NODE_ENV: 'development',
    });
  });

  it('converts an environment string port to a number', () => {
    expect(
      validateEnvironment({
        PORT: '4010',
        CORS_ORIGIN: 'https://mail.example/',
      }),
    ).toMatchObject({ PORT: 4010, CORS_ORIGIN: 'https://mail.example' });
  });

  it.each(['abc', '0', '-1', '65536', '3001.5', ''])(
    'rejects invalid PORT %s',
    (port) => {
      expect(() => validateEnvironment({ PORT: port })).toThrow('PORT');
    },
  );

  it.each(['*', 'not-a-url', 'ftp://example.com', 'https://example.com/path'])(
    'rejects invalid origin %s',
    (origin) => {
      expect(() => validateEnvironment({ CORS_ORIGIN: origin })).toThrow(
        'CORS_ORIGIN',
      );
    },
  );

  it('rejects a misspelled environment', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'developmnt' })).toThrow(
      'NODE_ENV',
    );
  });
});
