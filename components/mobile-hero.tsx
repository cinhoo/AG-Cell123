import { whatsappLink } from "@/config/company";

export function MobileHeroCopy() {
  return (
    <div className="mobile-hero-copy">
      <h1>
        <span>Pare de adiar</span>
        <span>seu próximo</span>
        <span className="mobile-hero-gold">upgrade.</span>
      </h1>
      <p className="mobile-hero-subtitle">
        Seu novo iPhone te espera na AG Cell.
      </p>
      <a
        className="gold-button mobile-hero-contact"
        href={whatsappLink()}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20.5 11.8a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.8Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M8.3 7.1c-.3 0-.7.4-.8.9-.3 1.2.4 3.1 2.1 4.8 1.7 1.7 3.6 2.4 4.8 2.1.5-.1.9-.5.9-.8l-.1-1c0-.2-.2-.3-.4-.4l-1.4-.7c-.2-.1-.4-.1-.5.1l-.7.8c-.7-.3-1.3-.8-1.8-1.3-.5-.5-1-1.1-1.3-1.8l.8-.7c.2-.1.2-.3.1-.5l-.7-1.4c-.1-.2-.2-.4-.4-.4l-.6-.1Z"
            fill="currentColor"
          />
        </svg>
        Fale com a loja
      </a>
      <ul className="mobile-hero-benefits" aria-label="Nossos diferenciais">
        <li>Novos</li>
        <li>Seminovos</li>
        <li>Qualidade</li>
      </ul>
    </div>
  );
}
