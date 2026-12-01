# دليل إضافة المجسمات الواقعية (.GLB / Mixamo / HDRI) — النسخة V9.0

محرك **V9.0** يدعم تلقائياً مجسمات **Draco-Compressed `.GLB`**، تحريكات **Mixamo الهيكلية**، وسماء **HDRI** التصويرية بدون تعديل سطر كود واحد!

## كيف تضيف مجسمات واقعية في 5 دقائق؟
1. حمّل المجسمات المجانية (رخصة CC0 / مجانية) بصيغة **`.glb`** (ويفضّل ضغطها بـ Draco لتبقى بحجم 300KB – 1.5MB فقط):
   - **المركبات (`hilux.glb`, `raksha.glb`):** من [Sketchfab](https://sketchfab.com/features/free-3d-models) ابحث عن `Toyota Hilux Pickup GLB` و`Auto Rickshaw TukTuk GLB` (فلتر: Downloadable + Free).
   - **الشخصيات والوحوش بحركات حقيقية (`survivor.glb`, `monster.glb`, `boss.glb`):** من [Mixamo.com](https://www.mixamo.com) (مجاني من Adobe) اختر شخصية ناجٍ أو وحش، حمّلها مع حركة `Running` ثم حوّلها لـ `.glb` (في Blender: File → Export → glTF 2.0 مع تفعيل خيار **Compression / Draco**).
   - **الأسلحة (`akm.glb`, `shotgun.glb`, `sniper.glb`):** من Sketchfab أو [Quaternius / Poly Pizza](https://poly.pizza) ابحث عن `AK47` / `Shotgun` / `Sniper` بصيغة `.glb`.
   - **سماء تصويرية حقيقية (`sky.hdr`):** من [Poly Haven HDRIs](https://polyhaven.com/hdris) حمّل سماء غروب أو ليل بدقة **1K `.hdr`** (حجمها ~1.5 MB فقط).

2. ضع الملفات داخل مجلد **`public/models/`** في المشروع.

3. افتح ملف **`public/models/models.json`** واكتب مسار الملفات التي أضفتها، مثال:
```json
{
  "kush_relic": "/models/kush_relic.glb",
  "slots": {
    "sky_hdr": "/models/sky.hdr",
    "hilux": "/models/hilux.glb",
    "raksha": "/models/raksha.glb",
    "akm": "/models/akm.glb",
    "shotgun": "/models/shotgun.glb",
    "sniper": "/models/sniper.glb",
    "survivor": "/models/survivor.glb",
    "monster": "/models/monster.glb",
    "boss": "/models/boss.glb"
  }
}
```
4. ارفع التحديث على **Vercel** — سيتعرف المحرك تلقائياً على حجم كل مجسم ويضبط ارتفاعه وظلاله وتحريكاته ويستبدل الشكل البرمجي بالمجسم الواقعي فوراً!
