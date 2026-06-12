'use client'

import React from 'react';
import Link from 'next/link';
import {
  Ticket,
  Sparkles,
  Users,
  MapPin,
  Heart,
  Zap,
  ChevronRight,
} from 'lucide-react';
import { BlurFade } from '@/components/ui/blur-fade';
import { TextAnimate } from '@/components/ui/text-animate';
import { AnimatedShinyText } from '@/components/ui/animated-shiny-text';
import { MagicCard } from '@/components/ui/magic-card';
import { NumberTicker } from '@/components/ui/number-ticker';
import { ShimmerButton } from '@/components/ui/shimmer-button';

const AboutPage: React.FC = () => {
  const values = [
    {
      icon: Sparkles,
      title: 'Experiência',
      description: 'Criamos momentos que ficam na memória. Cada evento é pensado para conectar pessoas.',
      gradientFrom: '#FF3366',
      gradientTo: '#FF6B35',
    },
    {
      icon: Zap,
      title: 'Inovação',
      description: 'Tecnologia a serviço da diversão. Plataforma intuitiva para produtores e participantes.',
      gradientFrom: '#FF6B35',
      gradientTo: '#FFD60A',
    },
    {
      icon: Heart,
      title: 'Comunidade',
      description: 'Unimos pessoas que amam eventos. Uma rede vibrante de cultura e entretenimento.',
      gradientFrom: '#ec4899',
      gradientTo: '#FF3366',
    },
  ];

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Hero */}
      <section className="relative py-20 sm:py-28 bg-bg-secondary overflow-hidden">
        <div className="absolute inset-0 bg-gradient-section opacity-50" />
        <div className="absolute top-20 right-10 w-72 h-72 bg-brand-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-brand-secondary/10 rounded-full blur-3xl" />
        <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <BlurFade delay={0.1} duration={0.5}>
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-bg-card border border-border-subtle mb-8">
                <Ticket className="h-4 w-4 text-brand-primary" />
                <span className="text-body-sm font-medium text-text-secondary">Sobre o VelvetPass</span>
              </div>
              <TextAnimate
                as="h1"
                animation="blurInUp"
                by="word"
                startOnView={false}
                className="text-display-xl sm:text-display-2xl font-extrabold text-text-primary mb-6"
              >
                Transformando noites em memórias
              </TextAnimate>
              <p className="text-body-lg text-text-secondary">
                <AnimatedShinyText shimmerWidth={120} className="text-text-secondary">
                  Nascemos em Salvador com a missão de democratizar o acesso a eventos incríveis.
                  Conectamos produtores e público em uma plataforma pensada para quem ama cultura e entretenimento.
                </AnimatedShinyText>
              </p>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 border-y border-border-subtle">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <BlurFade delay={0.1} inView inViewMargin="-50px">
              <div className="text-center">
                <NumberTicker
                  value={500}
                  startValue={0}
                  delay={0.3}
                  className="text-4xl sm:text-5xl font-bold text-brand-primary"
                />
                <p className="text-body-md text-text-muted mt-2">Eventos realizados</p>
              </div>
            </BlurFade>
            <BlurFade delay={0.2} inView inViewMargin="-50px">
              <div className="text-center">
                <NumberTicker
                  value={25000}
                  startValue={0}
                  delay={0.4}
                  className="text-4xl sm:text-5xl font-bold text-brand-primary"
                />
                <p className="text-body-md text-text-muted mt-2">Participantes</p>
              </div>
            </BlurFade>
            <BlurFade delay={0.3} inView inViewMargin="-50px">
              <div className="text-center">
                <NumberTicker
                  value={12}
                  startValue={0}
                  delay={0.5}
                  className="text-4xl sm:text-5xl font-bold text-brand-primary"
                />
                <p className="text-body-md text-text-muted mt-2">Cidades</p>
              </div>
            </BlurFade>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="py-20">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <BlurFade delay={0.1} inView direction="left">
              <div>
                <span className="text-label text-brand-primary font-semibold uppercase tracking-wider">
                  Nossa História
                </span>
                <h2 className="text-heading-xl font-bold text-text-primary mt-4 mb-6">
                  De Salvador para o Brasil
                </h2>
                <p className="text-body-lg text-text-secondary mb-4">
                  O VelvetPass nasceu da paixão por cultura e tecnologia. Em 2024, unimos uma equipe
                  que vivia a cena de eventos da capital baiana e queriam torná-la mais acessível.
                </p>
                <p className="text-body-lg text-text-secondary">
                  Hoje somos a ponte entre produtores que buscam alcançar seu público e pessoas que
                  querem descobrir o que a cidade tem de melhor — shows, festivais, teatros e muito mais.
                </p>
              </div>
            </BlurFade>
            <BlurFade delay={0.2} inView direction="right">
              <div className="relative">
                <div className="aspect-square max-w-md mx-auto rounded-2xl overflow-hidden border border-border-subtle shadow-lg">
                  <iframe
                    title="Mapa de Salvador"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=-38.56%2C-13.02%2C-38.46%2C-12.92&layer=mapnik&marker=-12.97%2C-38.51"
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-card/95 backdrop-blur-sm border border-border-subtle shadow-lg">
                  <MapPin className="h-5 w-5 text-brand-primary shrink-0" />
                  <p className="text-body-sm text-text-primary font-medium">
                    Salvador, BA — Eventos que transformam a cidade
                  </p>
                </div>
                <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-brand-primary/20 rounded-full blur-2xl -z-10" />
              </div>
            </BlurFade>
          </div>
        </div>
      </section>

      {/* Values with MagicCard */}
      <section className="py-20 bg-bg-secondary">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <BlurFade delay={0.1} inView>
            <div className="text-center mb-16">
              <h2 className="text-heading-xl font-bold text-text-primary mb-4">
                O que nos move
              </h2>
              <p className="text-body-lg text-text-secondary max-w-2xl mx-auto">
                Nossos valores guiam cada decisão e cada funcionalidade da plataforma.
              </p>
            </div>
          </BlurFade>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item, index) => (
              <BlurFade key={item.title} delay={index * 0.1} inView>
                <MagicCard
                  gradientFrom={item.gradientFrom}
                  gradientTo={item.gradientTo}
                  gradientOpacity={0.15}
                  gradientSize={120}
                  className="h-full bg-bg-card border border-border-subtle rounded-card p-6 hover:shadow-card-glow transition-shadow"
                >
                  <div className="p-3 rounded-xl bg-bg-elevated w-fit mb-4">
                    <item.icon className="h-6 w-6 text-brand-primary" />
                  </div>
                  <h3 className="text-heading-lg font-semibold text-text-primary mb-2">
                    {item.title}
                  </h3>
                  <p className="text-body-md text-text-secondary">
                    {item.description}
                  </p>
                </MagicCard>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <BlurFade delay={0.1} inView>
            <div className="max-w-3xl mx-auto text-center p-8 sm:p-12 rounded-2xl bg-bg-card border border-border-subtle relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1 bg-gradient-brand" />
              <Users className="h-12 w-12 text-brand-primary mx-auto mb-6" />
              <h2 className="text-heading-xl font-bold text-text-primary mb-4">
                Nossa Missão
              </h2>
              <p className="text-body-lg text-text-secondary">
                Democratizar o acesso à cultura e ao entretenimento, conectando comunidades através
                de experiências memoráveis. Queremos que cada pessoa encontre o evento certo, no lugar
                certo, no momento certo — com <MapPin className="inline h-4 w-4 text-brand-primary" /> Salvador
                como ponto de partida para o Brasil.
              </p>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-bg-secondary">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <BlurFade delay={0.1} inView>
            <div className="text-center">
              <h2 className="text-heading-xl font-bold text-text-primary mb-4">
                Pronto para descobrir?
              </h2>
              <p className="text-body-lg text-text-secondary mb-8 max-w-xl mx-auto">
                Explore os melhores eventos da sua cidade e participe de experiências incríveis.
              </p>
              <Link href="/">
                <ShimmerButton
                  className="shadow-btn-cta rounded-full px-8 py-4 text-body-md font-semibold"
                >
                  Ver eventos
                  <ChevronRight className="ml-2 h-4 w-4" />
                </ShimmerButton>
              </Link>
            </div>
          </BlurFade>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
