import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

import indexnow as ix


class IndexNow(unittest.TestCase):
    def test_scope(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            urls = []
            for path in ('a', 'bad', 'mi-panel', 'hidden'):
                url = ix.ROOT + '/' + path + '/'
                urls.extend([url, url])
                (root / path).mkdir()
                canonical = ix.ROOT if path == 'bad' else url
                tag = '<meta name="robots" content="noindex, follow">' if path == 'hidden' else ''
                (root / path / 'index.html').write_text(f'<link rel="canonical" href="{canonical}">{tag}<h1>Hola</h1>')
            urls.extend(['https://other.example/', ix.ROOT + '/a/?x', ix.ROOT + '/a/../'])
            (root / 'sitemap.xml').write_text('<urlset>' + ''.join(f'<url><loc>{u}</loc></url>' for u in urls) + '</urlset>')
            first = ix.manifest(root)
            self.assertEqual(ix.delta({}, first), [urls[0]])
            self.assertEqual(ix.delta(first, first), [])
            page = root / 'a/index.html'
            page.write_text(page.read_text().replace('Hola', 'Nuevo'))
            self.assertEqual(ix.delta(first, ix.manifest(root)), [urls[0]])

    @patch('indexnow.github')
    def test_preview(self, api):
        bot = {'login': ix.BOT}
        api.side_effect = [{'sha': 'x'}, [dict(id=1, sha='x', environment='Preview', creator=bot)],
                           [dict(environment='Preview', state='success', creator=bot)]]
        with self.assertRaises(ValueError):
            ix.production('x')

    @patch.dict(os.environ, GITHUB_RUN_ID='3')
    @patch('indexnow.github')
    def test_cursor(self, api):
        run = dict(id=1, conclusion='success', head_sha='x', html_url='test')
        api.return_value = {'workflow_runs': [dict(id=2, conclusion='skipped'), run]}
        self.assertEqual(ix.cursor('x'), 'x')
        run['conclusion'] = 'cancelled'
        with self.assertRaises(ValueError):
            ix.cursor('x')

    @patch('indexnow.build_opener')
    @patch('builtins.print')
    def test_http(self, _, opener):
        send = opener.return_value.open
        ix.submit([])
        send.assert_not_called()
        for code in (200, 202):
            send.return_value.__enter__.return_value.status = code
            ix.submit([ix.ROOT])
        for code in (403, 429, 500):
            send.side_effect = HTTPError(ix.ROOT, code, '', {}, None)
            with self.assertRaises(ValueError):
                ix.submit([ix.ROOT])
        self.assertEqual(send.call_count, 5)


if __name__ == '__main__':
    unittest.main()
