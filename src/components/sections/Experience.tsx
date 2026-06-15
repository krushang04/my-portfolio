"use client";

import { useState, useEffect } from 'react';
import ContentContainer from '@/components/layout/ContentContainer';
import { ChevronRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import { ExperienceProps } from '@/lib/types';

type CompanyGroup = {
  company: string;
  logoUrl?: string;
  startDate: string;
  endDate?: string;
  roles: ExperienceProps['experiences'];
};

const Experience = () => {
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());
  const [expandedRoles, setExpandedRoles] = useState<Set<string>>(new Set());
  const [experiences, setExperiences] = useState<ExperienceProps['experiences']>([]);

  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        const response = await fetch('/api/experience');
        const data = await response.json();
        setExperiences(data);
        if (data.length > 0) {
          setExpandedCompanies(new Set([data[0].company]));
          setExpandedRoles(new Set([data[0].id]));
        }
      } catch (error) {
        console.error('Error fetching experiences:', error);
      }
    };
    fetchExperiences();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
  };

  // Group by company, preserving first-appearance order
  const companyGroups: CompanyGroup[] = experiences.reduce((acc, exp) => {
    const existing = acc.find(g => g.company === exp.company);
    if (existing) {
      existing.roles.push(exp);
      if (new Date(exp.startDate) < new Date(existing.startDate)) {
        existing.startDate = exp.startDate;
      }
      if (!exp.endDate) {
        existing.endDate = undefined;
      } else if (existing.endDate && new Date(exp.endDate) > new Date(existing.endDate)) {
        existing.endDate = exp.endDate;
      }
    } else {
      acc.push({
        company: exp.company,
        logoUrl: exp.logoUrl,
        startDate: exp.startDate,
        endDate: exp.endDate,
        roles: [exp],
      });
    }
    return acc;
  }, [] as CompanyGroup[]);

  const toggleCompany = (company: string) => {
    setExpandedCompanies(prev => {
      const next = new Set(prev);
      if (next.has(company)) next.delete(company); else next.add(company);
      return next;
    });
  };

  const toggleRole = (id: string) => {
    setExpandedRoles(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  if (!experiences || experiences.length === 0) return null;

  return (
    <section id="experience" className="py-12 bg-gray-50 dark:bg-midnight">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-center mb-8 text-gray-900 dark:text-white">
          Experience
        </h2>

        <ContentContainer>
          <div className="space-y-6">
            {companyGroups.map((group) => {
              const isCompanyExpanded = expandedCompanies.has(group.company);
              const isSingleRole = group.roles.length === 1;

              return (
                <div key={group.company} className="group">
                  {/* Company header */}
                  <div
                    onClick={() => toggleCompany(group.company)}
                    className="flex items-center gap-4 cursor-pointer"
                  >
                    {group.logoUrl ? (
                      <div className="relative w-12 h-12 md:w-14 md:h-14 rounded-full border border-gray-200 dark:border-gray-700 overflow-hidden flex-shrink-0">
                        <Image src={group.logoUrl} alt={`${group.company} logo`} fill className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 flex-shrink-0 border border-gray-200 dark:border-gray-700 text-lg md:text-xl font-bold">
                        {group.company.charAt(0)}
                      </div>
                    )}

                    <div className="flex-grow min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base md:text-lg font-semibold text-gray-900 dark:text-white">
                          {group.company}
                        </h3>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          {isCompanyExpanded
                            ? <ChevronDown className="w-4 h-4 md:w-5 md:h-5 text-gray-500 dark:text-gray-400" />
                            : <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-500 dark:text-gray-400" />
                          }
                        </div>
                      </div>
                      {/* When collapsed with multiple roles, show a summary */}
                      {!isCompanyExpanded && !isSingleRole && (
                        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm truncate">
                          {group.roles.map(r => r.title).join(' · ')}
                        </p>
                      )}
                      {isSingleRole && (
                        <p className="text-gray-900 dark:text-white text-xs md:text-sm">
                          {group.roles[0].title}
                        </p>
                      )}
                    </div>

                    <span className="text-xs md:text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap flex-shrink-0">
                      {formatDate(group.startDate)} - {group.endDate ? formatDate(group.endDate) : 'Present'}
                    </span>
                  </div>

                  {/* Expanded content */}
                  {isCompanyExpanded && (
                    isSingleRole ? (
                      // Single role — show description directly
                      group.roles[0].description && (
                        <div className="mt-4 ml-16">
                          <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 p-4 rounded-lg bg-card whitespace-pre-line border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-200">
                            {group.roles[0].description}
                          </p>
                        </div>
                      )
                    ) : (
                      // Multiple roles — nested timeline
                      <div className="mt-3 ml-16 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-4">
                        {group.roles.map((role) => (
                          <div key={role.id}>
                            <div
                              onClick={() => role.description && toggleRole(role.id)}
                              className={`flex items-center gap-2 ${role.description ? 'cursor-pointer' : ''}`}
                            >
                              <div className="flex-grow min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm md:text-base font-medium text-gray-800 dark:text-gray-200">
                                    {role.title}
                                  </span>
                                  {role.description && (
                                    expandedRoles.has(role.id)
                                      ? <ChevronDown className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                      : <ChevronRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                  )}
                                </div>
                              </div>
                            </div>

                            {expandedRoles.has(role.id) && role.description && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-600 dark:text-gray-300 p-3 rounded-lg bg-card whitespace-pre-line border border-gray-200 dark:border-gray-800 shadow-sm">
                                  {role.description}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </ContentContainer>
      </div>
    </section>
  );
};

export default Experience;
