package br.unifor.abeia.dto;

import br.unifor.abeia.model.Colmeia;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;

/** Dados que a API devolve para o aplicativo. */
public record ColmeiaResponse(
        String id,
        String nome,
        String apiarioId,
        String tipo,
        String posicao,
        String instaladaEm,
        String observacoes,
        String status,
        String prazoInspecao,
        String resumoInspecao,
        Double producaoPeriodoKg,
        List<String> problemas,
        JsonNode ultimaInspecao
) {
    public static ColmeiaResponse de(Colmeia colmeia) {
        return new ColmeiaResponse(
                colmeia.getId(),
                colmeia.getNome(),
                colmeia.getApiarioId(),
                colmeia.getTipo(),
                colmeia.getPosicao(),
                colmeia.getInstaladaEm(),
                colmeia.getObservacoes(),
                colmeia.getStatus(),
                colmeia.getPrazoInspecao(),
                colmeia.getResumoInspecao(),
                colmeia.getProducaoPeriodoKg(),
                colmeia.getProblemas(),
                colmeia.getUltimaInspecao()
        );
    }
}
