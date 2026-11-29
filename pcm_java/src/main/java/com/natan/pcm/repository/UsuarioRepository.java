package com.natan.pcm.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.natan.pcm.dto.UsuarioDesempenhoDTO;
import com.natan.pcm.model.Usuario;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    // Método extra para o seu Login futuramente (Mantido!)
    Optional<Usuario> findByNomeLogin(String nomeLogin);

    // 1. Filtrar usuários por cargo (Eletricista, Mecânico, etc.) para listar nas
    // tabelas
    List<Usuario> findByCargoIgnoreCase(String cargo);

    // 2. A QUERY DA COMPETIÇÃO (JPQL Avançado para o Placar de Líderes)
    // Conta as OS concluídas por técnico (userLow) e soma os minutos de execução.
    // "(fim - inicio) by minute" é HQL padrão do Hibernate 6+ (funciona no PostgreSQL).
    @Query("SELECT new com.natan.pcm.dto.UsuarioDesempenhoDTO(" +
            "u.id, u.nomeCompleto, u.cargo, u.fotoUrl, " +
            "COUNT(os.id), " +
            "SUM((os.dataHoraFim - os.dataHoraInicio) by minute)) " +
            "FROM Usuario u " +
            "LEFT JOIN OrdemServico os ON os.userLow = u AND os.dataHoraFim IS NOT NULL " +
            "GROUP BY u.id, u.nomeCompleto, u.cargo, u.fotoUrl " +
            "ORDER BY COUNT(os.id) DESC")
    List<UsuarioDesempenhoDTO> buscarPlacarLideres();
}