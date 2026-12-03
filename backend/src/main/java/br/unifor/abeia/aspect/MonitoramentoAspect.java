package br.unifor.abeia.aspect;

import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

/**
 * Programação Orientada a Aspectos: monitora os Services sem misturar esse
 * código às regras de negócio. Registra só o nome da operação, o tempo e o tipo
 * de erro; nunca os argumentos nem os dados do usuário (LGPD).
 */
@Aspect
@Component
public class MonitoramentoAspect {
    private static final Logger LOG = LoggerFactory.getLogger(MonitoramentoAspect.class);
    /** Meta de resposta do projeto: menos de 2 segundos. */
    private static final long LIMITE_LENTO_MS = 2000;

    @Pointcut("execution(public * br.unifor.abeia.service.*Service.*(..))")
    void operacaoDeServico() { }

    @Pointcut("execution(public * br.unifor.abeia.service.*Service.criar*(..))"
            + " || execution(public * br.unifor.abeia.service.*Service.atualizar*(..))"
            + " || execution(public * br.unifor.abeia.service.*Service.excluir*(..))"
            + " || execution(public * br.unifor.abeia.service.*Service.salvar*(..))")
    void gravacao() { }

    /** Mede o tempo de cada operação e registra as falhas, sem alterar o resultado. */
    @Around("operacaoDeServico()")
    public Object medir(ProceedingJoinPoint ponto) throws Throwable {
        long inicio = System.nanoTime();
        try {
            Object resultado = ponto.proceed();
            long ms = duracao(inicio);
            if (ms >= LIMITE_LENTO_MS) LOG.warn("[LENTO] {} levou {} ms", nome(ponto), ms);
            else LOG.info("[TEMPO] {} levou {} ms", nome(ponto), ms);
            return resultado;
        } catch (ResponseStatusException erro) {
            LOG.warn("[ERRO] {} respondeu {} após {} ms", nome(ponto), erro.getStatusCode().value(), duracao(inicio));
            throw erro;
        } catch (Throwable erro) {
            LOG.error("[ERRO] {} falhou com {} após {} ms", nome(ponto), erro.getClass().getSimpleName(), duracao(inicio));
            throw erro;
        }
    }

    /** Auditoria das gravações que realmente aconteceram. */
    @AfterReturning(pointcut = "gravacao()", returning = "resultado")
    public void auditar(JoinPoint ponto, Object resultado) {
        boolean naoEncontrado = Boolean.FALSE.equals(resultado)
                || (resultado instanceof Optional<?> opcional && opcional.isEmpty());
        if (!naoEncontrado) LOG.info("[AUDITORIA] {} concluída", nome(ponto));
    }

    private static String nome(JoinPoint ponto) {
        return ponto.getSignature().getDeclaringType().getSimpleName() + "." + ponto.getSignature().getName();
    }

    private static long duracao(long inicio) {
        return (System.nanoTime() - inicio) / 1_000_000;
    }
}
