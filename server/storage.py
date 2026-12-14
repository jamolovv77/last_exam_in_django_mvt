from whitenoise.storage import CompressedManifestStaticFilesStorage


class StaticStorage(CompressedManifestStaticFilesStorage):
    """Hashed + compressed static files. Also rewrites `import ... from "./x.js"`
    inside ES modules to the hashed file names, so browsers never mix old and
    new JavaScript after a deploy."""

    support_js_module_import_aggregation = True
