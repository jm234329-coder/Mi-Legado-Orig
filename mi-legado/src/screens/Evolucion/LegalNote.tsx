import { Icon } from '../../components/Icon/Icon';

export function LegalNote() {
  return (
    <div className="evo2-legal">
      <Icon name="info" size={15} />
      <span>
        Esta proyección es un modelo matemático teórico, no una garantía de rendimiento. Ningún instrumento
        financiero real — y en particular las opciones binarias — sostiene un porcentaje diario fijo y garantizado
        de forma consistente.
      </span>
    </div>
  );
}
