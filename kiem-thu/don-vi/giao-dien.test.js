import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html } from '../../public/js/html.js';
import * as nhan from '../../public/js/nhan.js';
import * as hangSo from '../../src/hang-so.js';

test('Tên trạng thái và vai trò trên giao diện khớp với máy chủ', () => {
  assert.deepEqual(nhan.TEN_TRANG_THAI, { ...hangSo.TEN_TRANG_THAI });
  assert.deepEqual(nhan.TEN_VAI_TRO, { ...hangSo.TEN_VAI_TRO });
});

test('Tên hành động và nhóm đề tài vừa với cột VARCHAR(50)', () => {
  for (const ten of [...Object.values(hangSo.HANH_DONG), ...Object.keys(hangSo.NHOM_DE_TAI)]) assert.ok(ten.length <= 50, ten);
});

test('Nội dung người dùng gõ không chạy được như mã HTML', () => {
  const doc = '<img src=x onerror=alert(1)>"\'&';
  assert.equal(String(html`<p title="${doc}">${[doc]}</p>`).includes('<img'), false);
  assert.equal(String(html`<p>${html`<b>${'<'}</b>`}${null}${false}${0}</p>`), '<p><b>&lt;</b>0</p>');
});
