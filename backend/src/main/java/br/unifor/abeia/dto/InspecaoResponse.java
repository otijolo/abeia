package br.unifor.abeia.dto;

import br.unifor.abeia.model.Inspecao;

import java.util.List;

/** Dados que a API devolve para o aplicativo. */
public record InspecaoResponse(
        String id,
        String colmeiaId,
        String data,
        String resumo,
        String status,
        String forcaColonia,
        Boolean rainhaObservada,
        Integer quadrosAbelhas,
        Integer quadrosCria,
        String postura,
        List<String> pragas,
        String observacoes
) {
    public static InspecaoResponse de(Inspecao inspecao) {
        return new InspecaoResponse(
                inspecao.getId(),
                inspecao.getColmeiaId(),
                inspecao.getData(),
                inspecao.getResumo(),
                inspecao.getStatus(),
                inspecao.getForcaColonia(),
                inspecao.getRainhaObservada(),
                inspecao.getQuadrosAbelhas(),
                inspecao.getQuadrosCria(),
                inspecao.getPostura(),
                inspecao.getPragas(),
                inspecao.getObservacoes()
        );
    }
}
