package br.unifor.abeia.dto;

import br.unifor.abeia.model.Apiario;

/** Dados que a API devolve para o aplicativo. */
public record ApiarioResponse(
        String id,
        String nome,
        String cidade,
        String uf,
        String descricao,
        String vegetacao,
        Boolean fonteAgua,
        String latitude,
        String longitude,
        String observacoes,
        Integer totalColmeias,
        String status
) {
    public static ApiarioResponse de(Apiario apiario) {
        return new ApiarioResponse(
                apiario.getId(),
                apiario.getNome(),
                apiario.getCidade(),
                apiario.getUf(),
                apiario.getDescricao(),
                apiario.getVegetacao(),
                apiario.getFonteAgua(),
                apiario.getLatitude(),
                apiario.getLongitude(),
                apiario.getObservacoes(),
                apiario.getTotalColmeias(),
                apiario.getStatus()
        );
    }
}
