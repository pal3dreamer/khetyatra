import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { parsePaging, pageEnvelope, pagingMeta, MAX_LIMIT } from "../services/pagination.js";

describe("CS-D — Pagination (docs/mobile/01 §5)", () => {
  it("returns null limit when no paging params are given (web parity)", () => {
    const paging = parsePaging({});
    assert.equal(paging.limit, null);
    assert.equal(paging.offset, 0);
  });

  it("applies defaults when limit is supplied but invalid", () => {
    assert.equal(parsePaging({ limit: "abc" }).limit, 20);
    assert.equal(parsePaging({ limit: "-5" }).limit, 20);
    assert.equal(parsePaging({ limit: "0" }).limit, 20);
  });

  it("caps limit at MAX_LIMIT (50)", () => {
    assert.equal(parsePaging({ limit: "500" }).limit, MAX_LIMIT);
  });

  it("clamps negative / garbage offsets to 0", () => {
    assert.equal(parsePaging({ limit: "10", offset: "-3" }).offset, 0);
    assert.equal(parsePaging({ limit: "10", offset: "x" }).offset, 0);
  });

  it("decodes a cursor offset (base64url) as an alias for offset", () => {
    const cursor = Buffer.from("40", "utf8").toString("base64url");
    const paging = parsePaging({ limit: "10", cursor });
    assert.equal(paging.offset, 40);
  });

  it("pages rows and reports next_offset / next_cursor", () => {
    const paging = { limit: 2, offset: 0 };
    const rows = [{ id: 1 }, { id: 2 }, { id: 3 }]; // limit+1 fetch
    const page = pageEnvelope(rows, paging);
    assert.equal(page.data.length, 2);
    assert.equal(page.next_offset, 2);
    assert.equal(page.next_cursor, Buffer.from("2", "utf8").toString("base64url"));
    const meta = pagingMeta(paging, page) as Record<string, unknown>;
    assert.equal(meta.next_offset, 2);
    assert.equal(meta.next_cursor, page.next_cursor);
  });

  it("reports no next page on the last page", () => {
    const paging = { limit: 5, offset: 0 };
    const page = pageEnvelope([{ id: 1 }], paging);
    assert.equal(page.next_offset, null);
    assert.equal(page.next_cursor, null);
  });

  it("passes rows through untouched when paging was not requested", () => {
    const rows = [{ id: 1 }, { id: 2 }];
    const page = pageEnvelope(rows, { limit: null, offset: 0 });
    assert.equal(page.data.length, 2);
    assert.equal(page.next_offset, null);
    assert.deepEqual(pagingMeta({ limit: null, offset: 0 }, page), {});
  });
});
