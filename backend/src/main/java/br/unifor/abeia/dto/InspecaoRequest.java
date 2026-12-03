package br.unifor.abeia.dto;

import br.unifor.abeia.model.Inspecao;

import java.util.List;

/** Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor. */
public record InspecaoRequest(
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
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual (listas ficam vazias). */
    public Inspecao paraModelo() {
        Inspecao inspecao = new Inspecao();
        inspecao.setColmeiaId(colmeiaId);
        inspecao.setData(data);
        inspecao.setResumo(resumo);
        inspecao.setStatus(status);
        inspecao.setForcaColonia(forcaColonia);
        inspecao.setRainhaObservada(rainhaObservada);
        inspecao.setQuadrosAbelhas(quadrosAbelhas);
        inspecao.setQuadrosCria(quadrosCria);
        inspecao.setPostura(postura);
        if (pragas != null) inspecao.setPragas(pragas);
        inspecao.setObservacoes(observacoes);
        return inspecao;
    }
}
