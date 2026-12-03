package br.unifor.abeia.dto;

import br.unifor.abeia.model.Perfil;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor. */
public record PerfilRequest(
        @NotBlank(message = "Informe o nome.")
        String nome,
        @NotBlank(message = "Informe o e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String email,
        String iniciais,
        String telefone
) {
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual. */
    public Perfil paraModelo() {
        Perfil perfil = new Perfil();
        perfil.setNome(nome);
        perfil.setEmail(email);
        perfil.setIniciais(iniciais);
        perfil.setTelefone(telefone);
        return perfil;
    }
}
