// CloudFront Function "chaselaw-redirects" (viewer request, cloudfront-js-2.0).
// 1. Sends page addresses from the pre-2021 site to the matching homepage section.
// 2. Sends chaselawflorida.com to www.chaselawflorida.com, keeping path and query string.
// Everything else passes through unchanged, so unknown addresses still return 404.
// Rollback: server/cloudfront/rollback-redirects.sh
var APEX = 'chaselawflorida.com';
var SITE = 'https://www.chaselawflorida.com';
var OLD_PAGES = {
  '/index.php': '/',
  '/about-us.html': '/#about',
  '/practice-areas.html': '/#about',
  '/insurance-litigation.html': '/#about',
  '/attorney.html': '/#attorney',
  '/component/content/article/96-lawyer.html': '/#attorney',
  '/location.html': '/#contact',
  '/contact-us.html': '/#contact'
};

function queryString(qs) {
  var parts = [];
  Object.keys(qs || {}).forEach(function (key) {
    (qs[key].multiValue || [qs[key]]).forEach(function (item) {
      parts.push(item.value === '' ? key : key + '=' + item.value);
    });
  });
  return parts.length ? '?' + parts.join('&') : '';
}

function handler(event) {
  var request = event.request;
  var path = request.uri.toLowerCase();
  var target = Object.prototype.hasOwnProperty.call(OLD_PAGES, path) ? OLD_PAGES[path] : '';
  if (!target && path.indexOf('/practice-areas/') === 0) target = '/#about';
  var host = request.headers.host ? request.headers.host.value.toLowerCase() : '';
  if (!target && host === APEX) target = request.uri + queryString(request.querystring);
  if (!target) return request;
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: {
      location: { value: SITE + target },
      'cache-control': { value: 'public, max-age=3600' }
    }
  };
}
