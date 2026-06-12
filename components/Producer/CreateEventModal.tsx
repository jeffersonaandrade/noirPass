'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Calendar, MapPin, FileText, Tag, Image } from 'lucide-react';
import { useEvents } from '@/hooks/useEvents';
import { useTags } from '@/hooks/useTags';
import { useNotifications } from '@/contexts/NotificationContext';
import { getApiErrorMessage } from '@/lib/get-api-error-message';
import { EventCategory } from '@/types';
import { CATEGORIES } from '@/constants/categories';
import { MagicCard } from '../ui/magic-card';
import { ShimmerButton } from '../ui/shimmer-button';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateEventModal: React.FC<CreateEventModalProps> = ({ isOpen, onClose }) => {
  const { createEvent } = useEvents();
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(false);

  const { tags: availableTags } = useTags();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    address: '',
    category: '' as EventCategory | '',
    price: '',
    capacity: '',
    image: '',
    tags: [] as string[],
  });

  const cities = [
    { value: '', label: 'Selecione a cidade' },
    { value: 'Salvador, BA', label: 'Salvador, BA' },
    { value: 'São Paulo, SP', label: 'São Paulo, SP' },
    { value: 'Rio de Janeiro, RJ', label: 'Rio de Janeiro, RJ' },
    { value: 'Belo Horizonte, MG', label: 'Belo Horizonte, MG' },
    { value: 'Recife, PE', label: 'Recife, PE' },
    { value: 'Fortaleza, CE', label: 'Fortaleza, CE' },
    { value: 'Curitiba, PR', label: 'Curitiba, PR' },
    { value: 'Porto Alegre, RS', label: 'Porto Alegre, RS' },
    { value: 'Brasília, DF', label: 'Brasília, DF' },
  ];

  const categories = CATEGORIES;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCategorySelect = (value: EventCategory) => {
    setFormData((prev) => ({ ...prev, category: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.title ||
      !formData.description ||
      !formData.date ||
      !formData.time ||
      !formData.location ||
      !formData.category
    ) {
      addNotification({
        title: 'Campos obrigatórios',
        message: 'Preencha título, descrição, data, hora, local e categoria',
        type: 'error',
      });
      return;
    }

    setLoading(true);
    try {
      const eventData = {
        title: formData.title,
        description: formData.description,
        date: `${formData.date}T${formData.time}:00.000Z`,
        location: formData.location,
        address: formData.address || formData.location,
        category: formData.category,
        price: formData.price ? parseFloat(formData.price) : undefined,
        capacity: formData.capacity ? parseInt(formData.capacity) : undefined,
        image: formData.image || undefined,
        tags: formData.tags.length > 0 ? formData.tags : undefined,
      };

      await createEvent(eventData);

      addNotification({
        title: 'Evento criado',
        message: 'O evento foi criado e está aguardando aprovação',
        type: 'success',
      });

      setFormData({
        title: '',
        description: '',
        date: '',
        time: '',
        location: '',
        address: '',
        category: '',
        price: '',
        capacity: '',
        image: '',
        tags: [],
      });

      onClose();
    } catch (error: unknown) {
      addNotification({
        title: 'Erro ao criar evento',
        message: getApiErrorMessage(error, 'Ocorreu um erro ao criar o evento'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const inputClass =
    'w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all';
  const labelClass = 'block text-body-md font-medium text-text-secondary mb-2';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="bg-bg-card rounded-card shadow-modal border border-border-subtle max-w-2xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border-subtle">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-brand">
                <Plus className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-heading-xl font-bold text-text-primary">
                  Criar Novo Evento
                </h2>
                <p className="text-body-sm text-text-muted mt-0.5">
                  Preencha as informações do evento
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col">
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)] space-y-6">
              {/* Informações Básicas */}
              <MagicCard
                gradientFrom="#FF3366"
                gradientTo="#FF6B35"
                gradientOpacity={0.06}
                gradientSize={100}
                className="bg-bg-elevated/50 rounded-xl p-5 border border-border-subtle"
              >
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="h-4 w-4 text-brand-primary" />
                  <h3 className="text-heading-md font-semibold text-text-primary">
                    Informações Básicas
                  </h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Título do evento *</label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className={inputClass}
                      placeholder="Ex: Festival de Música ao Vivo"
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Descrição *</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={3}
                      className={`${inputClass} resize-none`}
                      placeholder="Descreva o evento, atrações e o que o público pode esperar..."
                      required
                    />
                  </div>
                </div>
              </MagicCard>

              {/* Data e Horário */}
              <MagicCard
                gradientFrom="#3b82f6"
                gradientTo="#22C55E"
                gradientOpacity={0.06}
                gradientSize={80}
                className="bg-bg-elevated/50 rounded-xl p-5 border border-border-subtle"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="h-4 w-4 text-brand-primary" />
                  <h3 className="text-heading-md font-semibold text-text-primary">
                    Data e Horário
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Data *</label>
                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Hora *</label>
                    <input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>
              </MagicCard>

              {/* Localização */}
              <MagicCard
                gradientFrom="#FF6B35"
                gradientTo="#FFD60A"
                gradientOpacity={0.06}
                gradientSize={80}
                className="bg-bg-elevated/50 rounded-xl p-5 border border-border-subtle"
              >
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="h-4 w-4 text-brand-primary" />
                  <h3 className="text-heading-md font-semibold text-text-primary">
                    Localização
                  </h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Local / Cidade *</label>
                    <select
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      className={inputClass}
                      required
                    >
                      {cities.map((city) => (
                        <option key={city.value || 'empty'} value={city.value}>
                          {city.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Endereço completo</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className={inputClass}
                      placeholder="Rua, número, bairro..."
                    />
                  </div>
                </div>
              </MagicCard>

              {/* Categoria e Detalhes */}
              <MagicCard
                gradientFrom="#ec4899"
                gradientTo="#FF3366"
                gradientOpacity={0.06}
                gradientSize={80}
                className="bg-bg-elevated/50 rounded-xl p-5 border border-border-subtle"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Tag className="h-4 w-4 text-brand-primary" />
                  <h3 className="text-heading-md font-semibold text-text-primary">
                    Categoria e Detalhes
                  </h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Categoria *</label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => handleCategorySelect(cat.value)}
                          className={`px-3 py-2 rounded-full text-body-sm font-medium transition-all ${
                            formData.category === cat.value
                              ? 'bg-gradient-brand text-white shadow-btn-cta'
                              : 'bg-bg-card text-text-secondary border border-border-subtle hover:bg-bg-elevated hover:text-text-primary'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Preço (R$)</label>
                      <input
                        type="number"
                        name="price"
                        value={formData.price}
                        onChange={handleInputChange}
                        min="0"
                        step="0.01"
                        className={inputClass}
                        placeholder="0 = Gratuito"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Capacidade</label>
                      <input
                        type="number"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleInputChange}
                        min="1"
                        className={inputClass}
                        placeholder="Opcional"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={`${labelClass} flex items-center gap-2`}>
                      <Image className="h-4 w-4" />
                      URL da imagem
                    </label>
                    <input
                      type="url"
                      name="image"
                      value={formData.image}
                      onChange={handleInputChange}
                      className={inputClass}
                      placeholder="https://exemplo.com/imagem.jpg"
                    />
                  </div>
                  {availableTags.length > 0 && (
                    <div>
                      <label className={labelClass}>Tags</label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {availableTags.map((tag) => {
                          const isSelected = formData.tags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  tags: isSelected
                                    ? prev.tags.filter((t) => t !== tag)
                                    : [...prev.tags, tag],
                                }));
                              }}
                              className={`px-3 py-1.5 rounded-full text-body-sm font-medium transition-all ${
                                isSelected
                                  ? 'bg-brand-primary text-white'
                                  : 'bg-bg-card text-text-secondary border border-border-subtle hover:bg-bg-elevated hover:text-text-primary'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        placeholder="Ou digite tags separadas por vírgula"
                        className={inputClass}
                        onBlur={(e) => {
                          const value = e.target.value.trim();
                          if (value) {
                            const newTags = value
                              .split(',')
                              .map((t) => t.trim())
                              .filter((t) => t && !formData.tags.includes(t));
                            if (newTags.length > 0) {
                              setFormData((prev) => ({
                                ...prev,
                                tags: [...prev.tags, ...newTags],
                              }));
                              e.target.value = '';
                            }
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const input = e.currentTarget;
                            const value = input.value.trim();
                            if (value) {
                              const newTags = value
                                .split(',')
                                .map((t) => t.trim())
                                .filter((t) => t && !formData.tags.includes(t));
                              if (newTags.length > 0) {
                                setFormData((prev) => ({
                                  ...prev,
                                  tags: [...prev.tags, ...newTags],
                                }));
                                input.value = '';
                              }
                            }
                          }
                        }}
                      />
                      {formData.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {formData.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brand-primary/15 text-brand-primary text-body-sm"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    tags: prev.tags.filter((t) => t !== tag),
                                  }))
                                }
                                className="hover:text-error"
                                aria-label={`Remover ${tag}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </MagicCard>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-border-subtle bg-bg-primary/50">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-body-md font-medium text-text-secondary hover:text-text-primary hover:bg-bg-elevated rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <ShimmerButton
                type="submit"
                disabled={loading}
                className="rounded-full px-6 py-2.5 text-body-md font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                    Criando...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Evento
                  </>
                )}
              </ShimmerButton>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CreateEventModal;
