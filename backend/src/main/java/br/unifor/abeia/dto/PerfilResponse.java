package br.unifor.abeia.dto;

import br.unifor.abeia.model.Perfil;

/** Dados que a API devolve para o aplicativo. */
public record PerfilResponse(
        String id,
        String nome,
        String email,
        String iniciais,
        String telefone
) {
    public static PerfilResponse de(Perfil perfil) {
        return new PerfilResponse(
                perfil.getId(),
                perfil.getNome(),
                perfil.getEmail(),
                perfil.getIniciais(),
                perfil.getTelefone()
        );
    }
}
