// CloudFront Function "chaselaw-redirects" (viewer request, cloudfront-js-2.0).
// Sends page addresses from the pre-2021 site to the matching homepage section.
// Everything else passes through unchanged, so unknown addresses still return 404.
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

function handler(event) {
  var request = event.request;
  var path = request.uri.toLowerCase();
  var target = Object.prototype.hasOwnProperty.call(OLD_PAGES, path) ? OLD_PAGES[path] : '';
  if (!target && path.indexOf('/practice-areas/') === 0) target = '/#about';
  if (!target) return request;
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: {
      location: { value: SITE + target },
      'cache-control': { value: 'public, max-age=86400' }
    }
  };
}
