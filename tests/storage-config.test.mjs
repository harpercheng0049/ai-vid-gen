import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { firebaseStorageOptions } from "../src/server/storage.mjs";

const bucket = "test-project.firebasestorage.app";
const noADC = () => assert.fail("Explicit credentials must never fall back to ADC");

test("Firebase accepts downloaded JSON with PEM newlines using the real SDK without network calls", async () => {
  // Generated only in memory; this key is not connected to a Google account.
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const json = JSON.stringify({ type: "service_account", project_id: "test-project",
    client_email: "test@test-project.iam.gserviceaccount.com", private_key: privateKey }, null, 2);
  const options = firebaseStorageOptions({ cert, applicationDefault: noADC }, {
    FIREBASE_STORAGE_BUCKET: bucket, FIREBASE_SERVICE_ACCOUNT_JSON: json,
  });
  const app = initializeApp(options, "storage-config-test");
  try { assert.equal(getStorage(app).bucket().name, bucket); }
  finally { await deleteApp(app); }
});

test("Firebase uses ADC only when the JSON setting is absent or blank and validates bucket names", () => {
  const credential = {};
  for (const value of [undefined, "", "  \n"]) {
    assert.deepEqual(firebaseStorageOptions({ applicationDefault: () => credential }, {
      FIREBASE_STORAGE_BUCKET: bucket, FIREBASE_SERVICE_ACCOUNT_JSON: value,
    }), { credential, storageBucket: bucket });
  }
  for (const value of [undefined, "", "gs://bucket", "bucket/path"]) {
    assert.throws(() => firebaseStorageOptions({ applicationDefault: noADC }, {
      FIREBASE_STORAGE_BUCKET: value,
    }), /FIREBASE_STORAGE_BUCKET/);
  }
});

test("Invalid JSON, missing fields and invalid private keys fail without leaking credential contents", () => {
  const marker = "secret-must-not-appear";
  for (const value of [`{"private_key":"${marker}",`, "null", "[]", '"string"',
    JSON.stringify({ type: "service_account", private_key: marker }),
    JSON.stringify({ type: "service_account", project_id: "test", client_email: "test@example.com", private_key: marker })]) {
    assert.throws(() => firebaseStorageOptions({ cert, applicationDefault: noADC }, {
      FIREBASE_STORAGE_BUCKET: bucket, FIREBASE_SERVICE_ACCOUNT_JSON: value,
    }), error => {
      assert.match(error.message, /FIREBASE_SERVICE_ACCOUNT_JSON/);
      assert.equal(error.cause, undefined);
      assert.ok(!error.stack.includes(marker));
      return true;
    });
  }
});
