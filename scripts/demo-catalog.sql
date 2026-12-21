-- 로컬 개발 DB용 도서 30종과 테스트 소장본 33권
-- 출처: 수원시 선경도서관 추천도서현황(2025-09-05), 공공데이터포털
-- https://www.data.go.kr/data/15148817/fileData.do
-- 이미 등록된 판본의 서지정보와 소장본은 보존하고, 기존 데모 판본의 미분류 분야만 채운다.

WITH demo_catalog (isbn13, title, authors_text, publisher, shelf_location, category_slug, copy_count) AS (
  VALUES
    ('9791130650678', '거인의 시간', '어맨사 임버', '다산북스', '데모 A · 업무·자기계발', 'self-development', 2),
    ('9788934995258', '메이크 타임', '제이크 냅', '김영사', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791165212384', '쇼터', '알렉스 수정 김 방', '더퀘스트', '데모 A · 업무·자기계발', 'business', 1),
    ('9791155815984', '내 머릿속 생각 끄기', '체이스 힐', '윌북', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9788964655825', '(하버드의)생각수업', '후쿠하라 마사히로', '엔트리:메가북스', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791190259149', '10초 15분 1주일', '미키 다케노부', '시크릿하우스', '데모 A · 업무·자기계발', 'business', 1),
    ('9791165210748', '시간 전쟁', '로라 밴더캠', '더퀘스트', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791187332060', '하기 싫은 일을 하는 힘', '홍주현', '사우', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791198440310', '모든 삶은 실수로 시작된다', '신태순', '나비스쿨', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791187498094', '정리가 필요한 인생', '루스 수컵', '수오서재', '데모 A · 업무·자기계발', 'self-development', 1),
    ('9791164051403', '퀀텀의 세계', '이순칠', '해나무', '데모 B · 과학·기술', 'science', 1),
    ('9788983718914', '김상욱의 양자 공부', '김상욱', '사이언스북스', '데모 B · 과학·기술', 'science', 2),
    ('9791190116473', '냉장고를 여니 양자역학이 나왔다', '박재용', 'MID:엠아이디', '데모 B · 과학·기술', 'science', 1),
    ('9791160803204', '슈뢰딩거의 고양이를 찾아서', '존 그리빈', '휴머니스트', '데모 B · 과학·기술', 'science', 1),
    ('9791166890871', '이토록 기묘한 양자', '존 그리빈', '바다', '데모 B · 과학·기술', 'science', 1),
    ('9788983718884', '물리의 정석 : 양자 역학 편', '레너드 서스킨드', '사이언스북스', '데모 B · 과학·기술', 'science', 1),
    ('9791161728759', '양자역학 쫌 아는 10대', '고재현', '풀빛', '데모 B · 과학·기술', 'science', 1),
    ('9791193638002', '시간여행을 위한 최소한의 물리학', '콜린 스튜어트', '미래의창', '데모 B · 과학·기술', 'science', 1),
    ('9791191600919', '게더타운&이프랜드', '박진주', '제이펍', '데모 B · 과학·기술', 'science', 1),
    ('9791140707775', '우주여행 무작정 따라하기', '에밀리아노 리치', '더퀘스트:길벗', '데모 B · 과학·기술', 'science', 1),
    ('9791161757063', '양자경제와 금융', '데이비드 오렐', '에이콘출판', '데모 C · 사회·인문·교양', 'business', 1),
    ('9788990247872', '무한한 가능성의 우주들', '로라 머시니-호턴', '동녘사이언스', '데모 C · 사회·인문·교양', 'science', 1),
    ('9791193127261', '더 웨이', '바이즈', '바른북스', '데모 C · 사회·인문·교양', 'self-development', 1),
    ('9788934977292', '당신 앞의 미래', '최윤식', '김영사', '데모 C · 사회·인문·교양', 'business', 1),
    ('9791192148427', '미세공격', '데럴드 윙 수', '다봄교육', '데모 C · 사회·인문·교양', 'humanities', 1),
    ('9791192913247', '식탁에서 만나는 유로메나', '라영순', '책과함께', '데모 C · 사회·인문·교양', 'humanities', 1),
    ('9791165921996', '라파엘로가 사랑한 철학자들', '김종성', 'BJpublic:비제이퍼블릭', '데모 C · 사회·인문·교양', 'humanities', 2),
    ('9788972918295', '검지 않은 깊은 산', '베키 스메서스트', '까치:까치글방', '데모 C · 사회·인문·교양', 'science', 1),
    ('9791159058646', '『향약구급방』에 나오는 고려시대 식물들', '신현철', '소명출판', '데모 C · 사회·인문·교양', 'science', 1),
    ('9791189895105', '마음의 중심이 무너지다', '엘린 색스', '소우주', '데모 C · 사회·인문·교양', 'lifestyle', 1)
), categorized_demo_books AS (
  UPDATE public.books AS book
  SET category_slug = demo.category_slug, updated_at = now()
  FROM demo_catalog AS demo
  WHERE book.isbn13 = demo.isbn13 AND book.category_slug IS NULL
    AND EXISTS (
      SELECT 1 FROM public.book_copies AS copy
      WHERE copy.book_id = book.id AND copy.inventory_code = 'DEMO-SK-' || book.isbn13 || '-1'
    )
  RETURNING book.id
), inserted_books AS (
  INSERT INTO public.books (isbn13, title, authors_text, publisher, category_slug)
  SELECT isbn13, title, authors_text, publisher, category_slug
  FROM demo_catalog AS demo
  WHERE NOT EXISTS (SELECT 1 FROM public.books AS book WHERE book.isbn13 = demo.isbn13)
  ON CONFLICT (isbn13) DO NOTHING
  RETURNING id, isbn13
), inserted_copies AS (
  INSERT INTO public.book_copies (book_id, inventory_code, shelf_location)
  SELECT book.id, 'DEMO-SK-' || book.isbn13 || '-' || copies.copy_number, demo.shelf_location
  FROM inserted_books AS book
  JOIN demo_catalog AS demo USING (isbn13)
  CROSS JOIN LATERAL generate_series(1, demo.copy_count) AS copies(copy_number)
  RETURNING id
)
SELECT
  (SELECT count(*) FROM inserted_books) AS books_added,
  (SELECT count(*) FROM inserted_copies) AS copies_added,
  (SELECT count(*) FROM categorized_demo_books) AS existing_demo_books_categorized;
