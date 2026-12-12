#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공공데이터포털 '한국에너지공단 에너지소비효율등급제도 기기부문 제품정보'를 받아
data/appliances.json 의 products 를 갱신합니다.

  서비스: 에너지소비효율등급제도 기기부문 제품정보 (B553530/eep/EEP_01_LIST)
  키 발급: https://www.data.go.kr/data/15083315/fileData.do 에서 활용신청

사용 예
  export DATA_GO_KR_SERVICE_KEY="발급받은 인코딩/디코딩 키"
  python3 scripts/fetch_energy_api.py                 # 전체 갱신
  python3 scripts/fetch_energy_api.py --pages 3       # 앞 3페이지만 (테스트)
  python3 scripts/fetch_energy_api.py --dry-run       # 파일을 쓰지 않고 요약만
  python3 scripts/fetch_energy_api.py --offline 응답.xml   # 저장해 둔 응답으로 갱신
  python3 scripts/fetch_energy_api.py --test          # 내장 샘플로 파서 점검

동작
  - 페이지를 끝까지 넘기며 items 를 모읍니다(numOfRows 최대 1000).
  - 원본 필드 이름이 바뀌어도 최대한 살리도록 한글/영문 키를 함께 조회합니다.
  - 실패하면 기존 data/appliances.json 을 건드리지 않습니다(임시 파일에 쓴 뒤 교체).
  - meta.apiSync 에 받은 시각·건수·서비스 URL 을 남깁니다.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

BASE_URL = "https://apis.data.go.kr/B553530/eep/EEP_01_LIST"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(ROOT, "data", "appliances.json")
KST = timezone.utc  # 파일에는 UTC ISO 문자열로 남기고, 사람이 읽을 때만 KST 표기

# 원본 응답에서 같은 뜻으로 쓰이는 키 후보
FIELD_ALIASES = {
    "company": ["업체명", "업체 명", "companyName", "entrpsNm", "entrprsNm"],
    "model": ["모델명", "모델", "modelName", "modelNm", "mdlNm"],
    "category": ["기자재명", "품목명", "품목", "itemName", "eqpmnNm", "mtrilNm"],
    "grade": ["효율등급", "등급", "efficiencyGrade", "grde", "effcGrd"],
    "power": ["소비전력량", "월간소비전력량", "소비전력", "powerConsumption", "cnsmpPwrQty"],
    "capacity": ["용량", "정격용량", "capacity", "cpct"],
    "registered": ["신고일자", "신고일", "등록일", "regDate", "registDe"],
}


def pick(raw: dict, key: str) -> str:
    for alias in FIELD_ALIASES[key]:
        if alias in raw and raw[alias] not in (None, ""):
            return str(raw[alias]).strip()
    return ""


def to_number(value: str):
    if not value:
        return None
    m = re.search(r"-?\d+(\.\d+)?", value.replace(",", ""))
    return float(m.group(0)) if m else None


def normalize(raw: dict) -> dict:
    """원본 1건을 사이트에서 쓰기 좋은 형태로 바꿉니다. 원본은 raw 로 보존."""
    grade = to_number(pick(raw, "grade"))
    return {
        "category": pick(raw, "category"),
        "company": pick(raw, "company"),
        "model": pick(raw, "model"),
        "grade": int(grade) if grade is not None else None,
        "power": to_number(pick(raw, "power")),
        "capacity": to_number(pick(raw, "capacity")),
        "registered": pick(raw, "registered"),
        "raw": raw,
    }


def _items_from_json(payload) -> list[dict]:
    # 공공데이터포턨 응답은 response.body.items.item 구조를 씁니다.
    node = payload
    for key in ("response", "body", "items"):
        if isinstance(node, dict) and key in node:
            node = node[key]
    if isinstance(node, dict) and "item" in node:
        node = node["item"]
    if isinstance(node, dict):
        return [node]
    if isinstance(node, list):
        return [x for x in node if isinstance(x, dict)]
    return []


def _total_from_json(payload) -> int:
    body = payload.get("response", {}).get("body", {}) if isinstance(payload, dict) else {}
    try:
        return int(body.get("totalCount") or 0)
    except (TypeError, ValueError):
        return 0


def parse_response(text: str) -> tuple[list[dict], int]:
    """JSON 또는 XML 응답을 (items, totalCount) 로 변환합니다."""
    text = text.strip()
    if text.startswith("{") or text.startswith("["):
        payload = json.loads(text)
        return _items_from_json(payload), _total_from_json(payload)

    root = ET.fromstring(text)
    tag = lambda el: el.tag.split("}")[-1]
    items = []
    for el in root.iter():
        if tag(el) != "item":
            continue
        raw = {}
        for child in el:
            name = tag(child)
            raw[name] = (child.text or "").strip()
            for sub in child:
                raw[tag(sub)] = (sub.text or "").strip()
        if raw:
            items.append(raw)
    total = 0
    for el in root.iter():
        if tag(el) == "totalCount" and (el.text or "").strip().isdigit():
            total = int(el.text.strip())
    return items, total


def build_url(service_key: str, page: int, rows: int, encoded_key: bool) -> str:
    key = service_key if encoded_key else urllib.parse.quote(service_key, safe="")
    params = f"serviceKey={key}&pageNo={page}&numOfRows={rows}&returnType=json"
    return f"{BASE_URL}?{params}"


def fetch_once(url: str, timeout: int = 30) -> str:
    req = urllib.request.Request(url, headers={
        "User-Agent": "electricity-calc-site/1.0 (+https://cspicks.github.io)",
        "Accept": "application/json, application/xml;q=0.9, */*;q=0.8",
    })
    with urllib.request.urlopen(req, timeout=timeout) as res:
        charset = res.headers.get_content_charset() or "utf-8"
        return res.read().decode(charset, errors="replace")


def collect(service_key: str, rows: int, max_pages: int, encoded_key: bool,
            pause: float = 0.3, verbose: bool = True) -> list[dict]:
    collected: list[dict] = []
    page = 1
    while page <= max_pages:
        url = build_url(service_key, page, rows, encoded_key)
        text = fetch_once(url)
        items, total = parse_response(text)
        if not items:
            if verbose:
                print(f"  {page}페이지: 항목 없음 (totalCount={total})")
            break
        collected.extend(items)
        if verbose:
            print(f"  {page}페이지: {len(items)}건 (누적 {len(collected)}/{total or '?'})")
        if total and len(collected) >= total:
            break
        if len(items) < rows:
            break
        page += 1
        time.sleep(pause)
    return collected


def summarize(products: list[dict]) -> None:
    by_cat: dict[tuple[str, int], list[float]] = {}
    for p in products:
        if p["category"] and p["grade"] and p["power"]:
            by_cat.setdefault((p["category"], p["grade"]), []).append(p["power"])
    if not by_cat:
        print("  요약할 수 있는 (품목·등급·소비전력) 조합이 없습니다.")
        return
    print("  품목 / 등급 / 건수 / 소비전력 중앙값")
    for (cat, grade), values in sorted(by_cat.items()):
        values.sort()
        mid = values[len(values) // 2]
        print(f"   - {cat:<14} {grade}등급 {len(values):>4}건  중앙값 {mid:g}")


def write_target(products: list[dict], source_note: str, dry_run: bool, keep: int = 5000) -> None:
    with open(TARGET, encoding="utf-8") as f:
        data = json.load(f)

    data["products"] = products[:keep]
    data.setdefault("meta", {})
    data["meta"]["apiSync"] = {
        "source": BASE_URL,
        "note": source_note,
        "fetchedAt": datetime.now(KST).isoformat(timespec="seconds"),
        "count": len(products[:keep]),
        "totalReceived": len(products),
    }
    if dry_run:
        print(f"  --dry-run: 파일을 쓰지 않았습니다. (받은 {len(products)}건)")
        return

    directory = os.path.dirname(TARGET)
    fd, tmp_path = tempfile.mkstemp(dir=directory, prefix=".appliances-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp_path, TARGET)
    except Exception:
        os.unlink(tmp_path)
        raise
    print(f"  저장: {TARGET} (products {len(products[:keep])}건)")


SAMPLE_XML = """<?xml version="1.0" encoding="UTF-8"?>
<response><body><totalCount>2</totalCount><items>
<item><기자재명>전기냉장고</기자재명><업체명>예시전자</업체명><모델명>RF-TEST1</모델명>
<효율등급>1</효율등급><소비전력량>21.6</소비전력량><용량>400</용량><신고일자>2026-05-01</신고일자></item>
<item><기자재명>제습기</기자재명><업체명>예시전자</업체명><모델명>DH-TEST</모델명>
<효율등급>3</효율등급><소비전력량>290</소비전력량><용량>16</용량></item>
</items></body></response>
"""

SAMPLE_JSON = """{"response":{"body":{"totalCount":1,"items":{"item":[
{"itemName":"전기냉방기","companyName":"예시전자","modelName":"AC-TEST","efficiencyGrade":"1","powerConsumption":"550"}]}}}}"""


def self_test() -> int:
    ok = True
    items, total = parse_response(SAMPLE_XML)
    if len(items) != 2 or total != 2:
        print("XML 파싱 실패", len(items), total)
        ok = False
    p = normalize(items[0])
    if p["category"] != "전기냉장고" or p["grade"] != 1 or p["power"] != 21.6:
        print("XML 정규화 실패", p)
        ok = False
    items2, total2 = parse_response(SAMPLE_JSON)
    p2 = normalize(items2[0])
    if p2["category"] != "전기냉방기" or p2["company"] != "예시전자" or p2["power"] != 550:
        print("JSON 정규화 실패", p2)
        ok = False
    if not os.path.isfile(TARGET):
        print("대상 파일 없음", TARGET)
        ok = False
    print("자체 점검 통과" if ok else "자체 점검 실패")
    return 0 if ok else 1


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="에너지소비효율등급 제품정보로 data/appliances.json 갱신")
    ap.add_argument("--pages", type=int, default=200, help="최대 페이지 수 (기본 200)")
    ap.add_argument("--rows", type=int, default=1000, help="페이지당 건수 (기본 1000)")
    ap.add_argument("--service-key", default=os.environ.get("DATA_GO_KR_SERVICE_KEY", ""))
    ap.add_argument("--encoded-key", action="store_true", help="이미 URL 인코딩된 키를 그대로 사용")
    ap.add_argument("--offline", metavar="FILE", help="저장해 둔 응답 파일로 갱신")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--test", action="store_true", help="내장 샘플로 파서 점검")
    args = ap.parse_args(argv)

    if args.test:
        return self_test()

    if not os.path.isfile(TARGET):
        print(f"대상 파일이 없습니다: {TARGET}", file=sys.stderr)
        return 1

    if args.offline:
        with open(args.offline, encoding="utf-8") as f:
            items, total = parse_response(f.read())
        print(f"오프라인 응답: {len(items)}건 (totalCount={total})")
    else:
        if not args.service_key:
            print("서비스 키가 없습니다. DATA_GO_KR_SERVICE_KEY 환경변수나 --service-key 로 넣어 주세요.\n"
                  "  키 발급: https://www.data.go.kr/data/15083315/fileData.do", file=sys.stderr)
            return 2
        try:
            items = collect(args.service_key, args.rows, args.pages, args.encoded_key)
        except urllib.error.HTTPError as e:
            print(f"HTTP 오류 {e.code}: {e.reason}", file=sys.stderr)
            return 1
        except urllib.error.URLError as e:
            print(f"네트워크 오류: {e.reason}", file=sys.stderr)
            return 1

    products = [normalize(x) for x in items]
    products = [p for p in products if p["model"] or p["category"]]
    if not products:
        print("정규화된 항목이 없습니다. 응답 형식을 확인하세요.", file=sys.stderr)
        return 1

    summarize(products)
    write_target(products, f"공공데이터포털 API 응답 {len(products)}건", args.dry_run)
    return 0


if __name__ == "__main__":
    sys.exit(main())
