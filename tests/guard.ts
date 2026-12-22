// Tests wipe data: refuse anything but a database whose name ends in _test
if (!/_test(\?|$)/.test(process.env.DATABASE_URL ?? '')) throw new Error('DATABASE_URL must point to a database ending in _test');
