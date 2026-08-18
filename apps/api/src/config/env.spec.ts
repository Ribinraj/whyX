describe('environment configuration', () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
    jest.resetModules();
  });

  it('fails closed when production JWT secrets are not explicitly configured', async () => {
    process.env.APP_ENV = 'production';
    delete process.env.JWT_ACCESS_SECRET;
    delete process.env.JWT_REFRESH_SECRET;
    const { environment } = await import('./env');

    expect(environment).toThrow(/are required/);
  });

  it('accepts distinct explicitly configured production JWT secrets', async () => {
    process.env.APP_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'production-access-secret-with-more-than-32-characters';
    process.env.JWT_REFRESH_SECRET = 'production-refresh-secret-with-more-than-32-characters';
    const { environment } = await import('./env');

    expect(environment()).toMatchObject({
      appEnv: 'production',
      accessSecret: process.env.JWT_ACCESS_SECRET,
      refreshSecret: process.env.JWT_REFRESH_SECRET,
    });
  });
});
