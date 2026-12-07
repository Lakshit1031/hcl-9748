package com.abes.payroll.repository;

import com.abes.payroll.*;

import java.util.Optional;

import com.abes.payroll.entity.SalaryStructure;
import org.springframework.data.jpa.repository.JpaRepository;



public interface SalaryStructureRepository
        extends JpaRepository<SalaryStructure, Long> {

    Optional<SalaryStructure> findByEmployeeId(Long employeeId);
}