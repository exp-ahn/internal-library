CREATE TABLE "book_categories" (
	"slug" varchar(32) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	CONSTRAINT "book_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "category_slug" varchar(32);--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_category_slug_fk" FOREIGN KEY ("category_slug") REFERENCES "public"."book_categories"("slug") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "books_category_slug_idx" ON "books" USING btree ("category_slug");--> statement-breakpoint
INSERT INTO "book_categories" ("slug", "name") VALUES
  ('literature', '문학'),
  ('humanities', '인문·사회'),
  ('business', '경제·경영'),
  ('self-development', '자기계발'),
  ('science', '과학·기술'),
  ('arts', '예술·문화'),
  ('lifestyle', '생활·건강');
