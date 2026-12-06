import unittest

from importar import fichas_excluidas


class ExclusaoDeEdicoes(unittest.TestCase):
    def test_port_e_remaster_da_expansao_nao_levam_o_jogo_base_junto(self):
        def ficha(slug, tipo=None, base=None):
            return {
                "url": f"/games/{slug}/",
                "relations": [{"tipo": tipo, "urls": [f"/games/{base}/"]}] if tipo else [],
            }

        registros = [
            ficha("port", "A port of", "remaster"),
            ficha("remaster", "A remaster of", "expansao"),
            ficha("expansao", "A standalone expansion of", "original"),
            ficha("original"),
            ficha("original-hd", "A remaster of", "original"),
        ]
        excluidas = fichas_excluidas(registros)
        self.assertTrue({"port", "remaster", "expansao"} <= excluidas)
        self.assertFalse({"original", "original-hd"} & excluidas)
