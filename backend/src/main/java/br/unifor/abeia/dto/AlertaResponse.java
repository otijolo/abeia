package br.unifor.abeia.dto;

import br.unifor.abeia.model.Alerta;

import java.util.List;

/** Dados que a API devolve para o aplicativo. */
public record AlertaResponse(
        String id,
        String titulo,
        String tituloDetalhe,
        String origem,
        String quando,
        String data,
        String status,
        String estado,
        String motivo,
        List<String> afetados,
        String colmeiaId
) {
    public static AlertaResponse de(Alerta alerta) {
        return new AlertaResponse(
                alerta.getId(),
                alerta.getTitulo(),
                alerta.getTituloDetalhe(),
                alerta.getOrigem(),
                alerta.getQuando(),
                alerta.getData(),
                alerta.getStatus(),
                alerta.getEstado(),
                alerta.getMotivo(),
                alerta.getAfetados(),
                alerta.getColmeiaId()
        );
    }
}
