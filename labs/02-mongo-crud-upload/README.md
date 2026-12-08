# 02 – CRUD with MongoDB + a photo per item

The same app as `01`. Every line that is new for uploads is marked `UPLOAD`.

```bash
npm install
MONGO_URL="your Atlas string" node app.js
```

**What the upload adds:**

| Where | What |
| --- | --- |
| `app.js` top | `multer.diskStorage` saves files to `uploads/` with a unique name; `app.use('/uploads', express.static(...))` serves them |
| the model | `photo: String` holds the **file name** only |
| create and edit routes | `upload.single('photo')` runs **before** your function. It saves the file into `req.file` and fills `req.body` |
| `validate(b, file, photoRequired)` | JPG/PNG only, at most 2 MB. Required on create, optional on edit |
| rejected form | `deleteFile(req.file.filename)`, so no rejected file stays on disk |
| edit with a new photo | delete the **old file**, then save the new name |
| delete | delete the document **and** its file |
| `form.ejs` | `enctype="multipart/form-data"` (without it: no file, empty body), `<input type="file" name="photo">`, and the current photo when editing |

**Several photos** (an album): `upload.array('photos', 6)` gives `req.files` (an array), with `<input type="file" name="photos" multiple>`. Store `photos: [String]` in the model and loop over them in the view.

**Traps:** the field name in `upload.single('photo')` must match the input's `name`. A file input can't be pre-filled, so show the current photo instead.
