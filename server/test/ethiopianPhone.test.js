import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import MaterialRequest from '../src/models/MaterialRequest.js';
import SupportRequest from '../src/models/SupportRequest.js';
import {
  canonicalizeEthiopianPhone,
  getEthiopianPhoneVariants,
  isValidEthiopianPhone,
  normalizeEthiopianPhone,
  validateEthiopianPhone,
} from '../../shared/ethiopianPhone.js';

test('accepts each supported Ethiopian mobile format', () => {
  for (const phone of [
    '+251912345678',
    '0912345678',
    '+251712345678',
    '0712345678',
  ]) {
    assert.equal(isValidEthiopianPhone(phone), true, phone);
    assert.equal(validateEthiopianPhone(phone), '');
  }
});

test('trims surrounding whitespace without accepting internal formatting', () => {
  assert.equal(normalizeEthiopianPhone('  +251912345678  '), '+251912345678');
  assert.equal(isValidEthiopianPhone('  +251912345678  '), true);
  assert.equal(isValidEthiopianPhone('+251 912345678'), false);
  assert.equal(isValidEthiopianPhone('+251912345678 '), true);
});

test('canonicalizes equivalent Ethiopian mobile formats for duplicate checks', () => {
  assert.equal(canonicalizeEthiopianPhone('0912345678'), '+251912345678');
  assert.equal(canonicalizeEthiopianPhone('+251912345678'), '+251912345678');
  assert.deepEqual(getEthiopianPhoneVariants('0912345678'), ['+251912345678', '0912345678']);
  assert.deepEqual(getEthiopianPhoneVariants('+251912345678'), ['+251912345678', '0912345678']);
  assert.deepEqual(getEthiopianPhoneVariants(''), []);
});

test('rejects invalid prefixes, lengths, and non-numeric characters', () => {
  for (const phone of [
    '+251612345678',
    '0612345678',
    '+25191234567',
    '09123456789',
    '+2519123456789',
    'abcdefghij',
  ]) {
    assert.equal(isValidEthiopianPhone(phone), false, phone);
    assert.notEqual(validateEthiopianPhone(phone), '');
  }
});

test('allows optional empty values and requires valid values when requested', () => {
  assert.equal(validateEthiopianPhone(''), '');
  assert.equal(validateEthiopianPhone('   '), '');
  assert.notEqual(validateEthiopianPhone('', { required: true }), '');
});

test('Mongoose support and material-request models enforce the shared phone rule', async () => {
  const validPhones = ['+251912345678', '0912345678', '+251712345678', '0712345678'];
  const invalidPhones = ['+251612345678', '0612345678', '+25191234567', '09123456789', '+2519123456789', 'abcdefghij'];

  for (const phone of validPhones) {
    const supportRequest = new SupportRequest({
      name: 'Phone Validation Test',
      email: 'phone-validation-test@bdu.edu.et',
      subject: 'Phone validation',
      message: 'Phone validation test',
      phone,
    });
    const materialRequest = new MaterialRequest({
      requestCode: 'PHONE-VALIDATION',
      requester: new mongoose.Types.ObjectId(),
      department: 'Computer Science',
      contactPhone: phone,
    });
    await supportRequest.validate();
    await materialRequest.validate();
  }

  for (const phone of invalidPhones) {
    const supportRequest = new SupportRequest({
      name: 'Phone Validation Test',
      email: 'phone-validation-test@bdu.edu.et',
      subject: 'Phone validation',
      message: 'Phone validation test',
      phone,
    });
    const materialRequest = new MaterialRequest({
      requestCode: 'PHONE-VALIDATION',
      requester: new mongoose.Types.ObjectId(),
      department: 'Computer Science',
      contactPhone: phone,
    });
    await assert.rejects(
      supportRequest.validate(),
      (error) => Boolean(error.errors.phone),
      phone,
    );
    await assert.rejects(
      materialRequest.validate(),
      (error) => Boolean(error.errors.contactPhone),
      phone,
    );
  }
});
