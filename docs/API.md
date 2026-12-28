# API مگامین

همه مسیرها زیر این ریشه‌اند:

`/wp-json/megamain/v1/`

فقط مدیر سایت به این API دسترسی دارد.

درخواست باید کوکی ورود وردپرس و هدر زیر را داشته باشد:

`X-WP-Nonce: <nonce ساخته‌شده با wp_rest>`

برنامه React همین API را صدا می‌زند.

## مسیرها

`GET /bootstrap` کاربر، سایت، دسترسی‌ها، نقش‌ها، منو، نسخه گیت و تنظیم TinyMCE

`GET /dashboard` کارت آمار، نوشته‌های تازه، دیدگاه‌های تازه

`GET /posts` فهرست نوشته یا برگه با `type` و `status` و `search`

`POST /posts` ساخت نوشته یا برگه

`GET /posts/{id}` خواندن یک مورد

`POST /posts/{id}` ذخیره همراه نامک، وضعیت دیدگاه و فیلدهای سئو

`DELETE /posts/{id}` انتقال به زباله‌دان

`GET /media` فهرست رسانه

`POST /media` بارگذاری فایل با فیلد `file`

`DELETE /media/{id}` حذف فایل

`GET /comments` فهرست دیدگاه

`POST /comments/{id}` با `action` برابر approve یا hold یا spam یا trash یا delete

`GET /users` فهرست کاربران

`POST /users` ساخت کاربر

`GET /users/{id}` یک کاربر

`POST /users/{id}` ویرایش کاربر

`DELETE /users/{id}` حذف کاربر

`GET /profile` شناسنامه کاربر جاری

`POST /profile` ذخیره شناسنامه

`GET /plugins` فهرست افزونه‌ها با نسخه و وضعیت بروزرسانی

`POST /plugins/toggle` با `file` و `active`

`GET /updates` فهرست بروزرسانی مگامین، وردپرس، افزونه و پوسته

`POST /updates/check` بررسی دوباره

`POST /updates/run` با `type` و `id`

`GET /megamain` نسخه نصب‌شده و نسخه گیت

`POST /megamain/check` بررسی نسخه گیت

`POST /megamain/update` بروزرسانی مگامین

`GET /themes` فهرست پوسته‌ها

`POST /themes/activate` با `stylesheet`

`GET /settings` تنظیمات عمومی و وضعیت پوسته

`POST /settings` ذخیره تنظیمات

`GET /terms` دسته‌ها یا برچسب‌ها با `taxonomy`

`POST /terms` ساخت یا ویرایش

`DELETE /terms/{id}` حذف

`GET /search` جستجوی منو و نوشته با `q`
