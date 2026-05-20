
const bcryptjs = require('bcryptjs');

async function hashPassword() {
  const plainPassword = 'departmenthead1';
  const hash = await bcryptjs.hash(plainPassword, 10);
  console.log('Hashed password:', hash);
}

hashPassword();