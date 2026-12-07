import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261207120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table if not exists "ai_traffic_visit" ("id" text not null, "source" text not null, "visitor_key" text not null, "landing_path" text not null, "referrer_host" text null, "utm_source" text null, "utm_medium" text null, "utm_campaign" text null, "cart_id" text null, "order_id" text null, "order_total" numeric null, "raw_order_total" jsonb null, "currency_code" text null, "converted_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ai_traffic_visit_pkey" primary key ("id"));`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_deleted_at" ON "ai_traffic_visit" ("deleted_at") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_source" ON "ai_traffic_visit" ("source") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_visitor_key" ON "ai_traffic_visit" ("visitor_key") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_cart_id" ON "ai_traffic_visit" ("cart_id") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_order_id" ON "ai_traffic_visit" ("order_id") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_traffic_visit_created_at" ON "ai_traffic_visit" ("created_at") WHERE deleted_at IS NULL;`)
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "ai_traffic_visit" cascade;`)
  }
}
