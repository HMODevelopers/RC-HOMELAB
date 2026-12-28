import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { hashPassword, checkPassword } from './password';
test('hash de contraseña con sal aleatoria', () => { const a=hashPassword('contraseña sintética'); const b=hashPassword('contraseña sintética'); assert.notEqual(a,b); assert.equal(checkPassword('contraseña sintética',a),true); assert.equal(checkPassword('incorrecta',a),false); });
