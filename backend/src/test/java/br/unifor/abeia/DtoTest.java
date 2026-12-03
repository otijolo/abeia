package br.unifor.abeia;

import br.unifor.abeia.dto.*;
import br.unifor.abeia.model.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Os DTOs não podem mudar o JSON que o aplicativo já usa. */
class DtoTest {
    private final ObjectMapper json = new ObjectMapper();

    private void mesmoJson(Object modelo, Object resposta) {
        assertEquals((JsonNode) json.valueToTree(modelo), (JsonNode) json.valueToTree(resposta));
    }

    @Test
    void respostasTemOMesmoJsonDosModelos() {
        mesmoJson(new Alerta("1", "t", "td", "o", "q", "d", "critico", "ativo", "m", List.of("a"), "c"),
                AlertaResponse.de(new Alerta("1", "t", "td", "o", "q", "d", "critico", "ativo", "m", List.of("a"), "c")));
        Apiario apiario = new Apiario("1", "n", "c", "CE", "d", "v", true, "-3", "-38", "o", 4, "normal");
        mesmoJson(apiario, ApiarioResponse.de(apiario));
        Colmeia colmeia = new Colmeia("1", "n", "a", "t", "p", "i", "o", "normal", "pz", "r", 2.5, List.of("x"));
        colmeia.setUltimaInspecao(json.createObjectNode().put("resumo", "ok"));
        mesmoJson(colmeia, ColmeiaResponse.de(colmeia));
        Inspecao inspecao = new Inspecao();
        inspecao.setId("1");
        inspecao.setRainhaObservada(true);
        inspecao.setQuadrosCria(3);
        inspecao.setPragas(List.of("Varroa"));
        mesmoJson(inspecao, InspecaoResponse.de(inspecao));
        Perfil perfil = new Perfil("1", "n", "e", "i", "t");
        mesmoJson(perfil, PerfilResponse.de(perfil));
        Producao producao = new Producao("1", "c", "d", 2.0, "kg", "o");
        mesmoJson(producao, ProducaoResponse.de(producao));
    }

    /** Campo a campo: tudo que entra no pedido tem que chegar ao modelo. */
    @Test
    void pedidosLevamTodosOsCamposAoModelo() {
        conferir(new AlertaRequest("t", "td", "o", "q", "d", "critico", "ativo", "m", List.of("a"), "c"),
                new AlertaRequest("t", "td", "o", "q", "d", "critico", "ativo", "m", List.of("a"), "c").paraModelo());
        ApiarioRequest apiario = new ApiarioRequest("n", "c", "CE", "d", "v", true, "-3", "-38", "o", "normal");
        conferir(apiario, apiario.paraModelo());
        ColmeiaRequest colmeia = new ColmeiaRequest("n", "a", "t", "p", "i", "o", "normal", "pz", "r", 2.5, List.of("x"));
        conferir(colmeia, colmeia.paraModelo());
        InspecaoRequest inspecao = new InspecaoRequest("c", "d", "r", "normal", "f", true, 1, 2, "p", List.of("x"), "o");
        conferir(inspecao, inspecao.paraModelo());
        PerfilRequest perfil = new PerfilRequest("n", "e", "i", "t");
        conferir(perfil, perfil.paraModelo());
        ProducaoRequest producao = new ProducaoRequest("c", "d", 2.0, "kg", "o");
        conferir(producao, producao.paraModelo());
    }

    private void conferir(Object pedido, Object modelo) {
        JsonNode enviado = json.valueToTree(pedido);
        JsonNode gravado = json.valueToTree(modelo);
        enviado.fields().forEachRemaining(campo -> assertEquals(campo.getValue(), gravado.get(campo.getKey()), campo.getKey()));
        assertTrue(gravado.path("id").isNull(), "o pedido não define o id");
    }

    @Test
    void campoNaoEnviadoFicaNuloParaNaoSobrescrever() throws Exception {
        Colmeia colmeia = json.readValue("{\"nome\":\"Nova\"}", ColmeiaRequest.class).paraModelo();
        assertEquals("Nova", colmeia.getNome());
        assertNull(colmeia.getStatus());
        assertNull(colmeia.getProducaoPeriodoKg());
    }
}
