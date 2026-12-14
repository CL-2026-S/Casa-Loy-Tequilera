import { resend, supabase, getFromEmail } from './clients.js';

/**
 * Sends a welcome email to a subscriber.
 * @param {string} email 
 * @param {string} subscriberId 
 * @param {string} siteUrl - base URL for links
 */
export async function sendWelcomeEmail(email, subscriberId, siteUrl) {
  if (!resend || !supabase) {
    console.warn("Resend or Supabase client not configured. Skipping welcome email.");
    return { success: false, error: "Clients not initialized" };
  }

  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?id=${subscriberId}`;
  const exploreUrl = `${siteUrl}/?utm_source=welcome_email&utm_medium=email&utm_campaign=welcome`;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Bienvenido a Casa Loy</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          background-color: #fcf9f3;
          font-family: 'Georgia', 'Times New Roman', serif;
          color: #1c1c18;
          -webkit-font-smoothing: antialiased;
        }
        table {
          border-collapse: collapse;
        }
        .wrapper {
          width: 100%;
          table-layout: fixed;
          background-color: #fcf9f3;
          padding-top: 40px;
          padding-bottom: 40px;
        }
        .main-card {
          width: 100%;
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border: 1px solid #e5e2dc;
          padding: 48px;
          box-sizing: border-box;
        }
        .header {
          text-align: center;
          margin-bottom: 40px;
        }
        .logo {
          max-height: 48px;
          width: auto;
        }
        .content {
          font-size: 15px;
          line-height: 1.8;
          color: #2F403E;
          margin-bottom: 40px;
          text-align: center;
        }
        .welcome-title {
          font-family: 'Georgia', serif;
          font-size: 24px;
          color: #1c1c18;
          margin-top: 0;
          margin-bottom: 24px;
          font-weight: normal;
          letter-spacing: 0.03em;
        }
        .welcome-text {
          margin-bottom: 24px;
          color: #4a4a46;
        }
        .btn-wrapper {
          text-align: center;
          margin-bottom: 40px;
        }
        .cta-button {
          display: inline-block;
          background-color: #8C4723;
          color: #ffffff !important;
          text-decoration: none;
          padding: 14px 32px;
          font-family: 'Montserrat', 'Helvetica', 'Arial', sans-serif;
          font-size: 11px;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.2em;
          transition: background-color 0.3s ease;
        }
        .footer {
          text-align: center;
          font-family: 'Montserrat', 'Helvetica', 'Arial', sans-serif;
          font-size: 10px;
          color: #8C4723;
          letter-spacing: 0.05em;
          border-top: 1px solid #f0eee8;
          padding-top: 30px;
          margin-top: 20px;
        }
        .footer a {
          color: #8C4723;
          text-decoration: underline;
        }
        .footer-address {
          color: #1c1c18;
          opacity: 0.6;
          margin-top: 12px;
          line-height: 1.5;
        }
      </style>
    </head>
    <body>
      <table class="wrapper" width="100%">
        <tr>
          <td>
            <div class="main-card">
              <div class="header">
                <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
              </div>
              <div class="content">
                <h1 class="welcome-title">Bienvenido a Casa Loy</h1>
                <p class="welcome-text">Ahora formas parte de una comunidad donde compartimos experiencias, historias, lanzamientos y la esencia de nuestra tradición tequilera.</p>
                <p class="welcome-text">Próximamente recibirás artículos seleccionados, novedades y experiencias exclusivas.</p>
              </div>
              <div class="btn-wrapper">
                <a href="${exploreUrl}" class="cta-button">Explorar Casa Loy</a>
              </div>
              <div class="footer">
                <p>Recibes este correo porque te suscribiste al newsletter de Casa Loy.</p>
                <p><a href="${unsubscribeUrl}">Darse de baja / Unsubscribe</a></p>
                <p class="footer-address">
                  Carretera Ayotlán–Atotonilco km 6.5, Las Villas, Jalisco.<br>
                  &copy; 2026 Casa Loy Tequilera. Todos los derechos reservados.
                </p>
              </div>
            </div>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    const fromEmail = getFromEmail();
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: 'Bienvenido a la comunidad Casa Loy',
      html: html,
    });

    if (error) {
      console.error("Resend API error sending welcome email:", error);
      return { success: false, error };
    }

    // Update welcome_email_sent to true in subscribers table
    await supabase
      .from('subscribers')
      .update({ welcome_email_sent: true })
      .eq('id', subscriberId);

    // Record welcome_email_sent event in email_events table
    await supabase
      .from('email_events')
      .insert({
        subscriber_id: subscriberId,
        event_type: 'welcome_email_sent',
      });

    return { success: true, messageId: data.id };
  } catch (err) {
    console.error("Exception in sendWelcomeEmail:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Sends the monthly blog newsletter to a list of subscribers.
 * @param {Array<Object>} subscribers - array of subscriber records { id, email }
 * @param {Array<Object>} articles - array of articles { title, desc, img, id }
 * @param {string} siteUrl - base URL for links
 */
export async function sendMonthlyNewsletter(subscribers, articles, siteUrl) {
  if (!resend || !supabase) {
    console.warn("Clients not initialized. Skipping monthly newsletter.");
    return { success: false, error: "Clients not initialized" };
  }

  if (subscribers.length === 0) {
    return { success: true, message: "No subscribers to send to." };
  }

  // Get current Month/Year in Spanish
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const currentDate = (() => {
    try {
      return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Mexico_City' }));
    } catch (e) {
      return new Date();
    }
  })();
  const monthName = months[currentDate.getMonth()];
  const yearName = currentDate.getFullYear();
  const subject = `Novedades y Experiencias Casa Loy - ${monthName} ${yearName}`;

  // Generate articles HTML blocks
  let articlesHtml = "";
  articles.forEach(art => {
    const artUrl = `${siteUrl}/?page=blog-post&id=${art.id}&utm_source=monthly_newsletter&utm_medium=email`;
    articlesHtml += `
      <div style="margin-bottom: 40px; border-bottom: 1px solid #e5e2dc; padding-bottom: 30px; text-align: left;">
        ${art.img ? `<img src="${art.img}" alt="${art.title}" style="width: 100%; max-height: 250px; object-fit: cover; margin-bottom: 16px;">` : ""}
        <span style="font-family: 'Montserrat', sans-serif; font-size: 10px; color: #8C4723; text-transform: uppercase; letter-spacing: 0.15em; font-weight: bold; display: block; margin-bottom: 8px;">${art.label || 'ARTÍCULO'}</span>
        <h3 style="font-family: 'Georgia', serif; font-size: 20px; color: #1c1c18; margin: 0 0 10px 0; font-weight: normal; line-height: 1.4;">${art.title}</h3>
        <p style="font-family: 'Georgia', serif; font-size: 14px; color: #4a4a46; line-height: 1.6; margin: 0 0 16px 0;">${art.desc}</p>
        <a href="${artUrl}" style="font-family: 'Montserrat', sans-serif; font-size: 11px; font-weight: bold; color: #8C4723; text-decoration: none; text-transform: uppercase; letter-spacing: 0.1em;">Leer artículo &rarr;</a>
      </div>
    `;
  });

  const fromEmail = getFromEmail();
  const blogUrl = `${siteUrl}/?page=blog&utm_source=monthly_newsletter&utm_medium=email`;

  const results = [];

  // Batch subscribers into groups of 100 (Resend Batch API limit)
  const batchSize = 100;
  for (let i = 0; i < subscribers.length; i += batchSize) {
    const chunk = subscribers.slice(i, i + batchSize);
    
    // Prepare individual emails for the batch
    const emailObjects = chunk.map(sub => {
      const unsubUrl = `${siteUrl}/api/newsletter/unsubscribe?id=${sub.id}`;
      const emailHtml = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
          <style>
            body { margin: 0; padding: 0; background-color: #fcf9f3; font-family: 'Georgia', 'Times New Roman', serif; color: #1c1c18; -webkit-font-smoothing: antialiased; }
            .wrapper { width: 100%; table-layout: fixed; background-color: #fcf9f3; padding-top: 40px; padding-bottom: 40px; }
            .main-card { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e2dc; padding: 48px; box-sizing: border-box; }
            .header { text-align: center; margin-bottom: 40px; }
            .logo { max-height: 40px; }
            .intro { font-size: 15px; line-height: 1.8; color: #1c1c18; text-align: center; margin-bottom: 40px; }
            .intro-title { font-family: 'Georgia', serif; font-size: 24px; font-weight: normal; margin-bottom: 12px; }
            .cta-button { display: inline-block; background-color: #8C4723; color: #ffffff !important; text-decoration: none; padding: 14px 32px; font-family: 'Montserrat', sans-serif; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.2em; }
            .footer { text-align: center; font-family: 'Montserrat', sans-serif; font-size: 10px; color: #8C4723; border-top: 1px solid #f0eee8; padding-top: 30px; margin-top: 40px; }
            .footer a { color: #8C4723; text-decoration: underline; }
            .footer-address { color: #1c1c18; opacity: 0.6; margin-top: 12px; }
          </style>
        </head>
        <body>
          <table class="wrapper" width="100%">
            <tr>
              <td>
                <div class="main-card">
                  <div class="header">
                    <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
                  </div>
                  <div class="intro">
                    <h1 class="intro-title">${monthName} en Casa Loy</h1>
                    <p style="color: #4a4a46;">Le presentamos las últimas crónicas, lanzamientos y novedades de nuestro blog y experiencias exclusivas.</p>
                  </div>
                  
                  <!-- Articles Feed -->
                  ${articlesHtml}
                  
                  <div style="text-align: center; margin-top: 40px; margin-bottom: 20px;">
                    <a href="${blogUrl}" class="cta-button">Leer artículos</a>
                  </div>
                  
                  <div class="footer">
                    <p>Recibes este correo porque estás suscrito al boletín mensual de Casa Loy.</p>
                    <p><a href="${unsubUrl}">Darse de baja / Unsubscribe</a></p>
                    <p class="footer-address">
                      Carretera Ayotlán–Atotonilco km 6.5, Las Villas, Jalisco.<br>
                      &copy; 2026 Casa Loy Tequilera. Todos los derechos reservados.
                    </p>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
      return {
        from: fromEmail,
        to: [sub.email],
        subject: subject,
        html: emailHtml,
      };
    });

    try {
      // Send batch via Resend
      const { data, error } = await resend.batch.send(emailObjects);
      
      if (error) {
        console.error(`Error sending batch starting at index ${i}:`, error);
        results.push({ success: false, error });
        continue;
      }

      // Record events in Supabase for all subscribers in this chunk
      const eventRows = chunk.map(sub => ({
        subscriber_id: sub.id,
        event_type: 'newsletter_sent'
      }));

      await supabase.from('email_events').insert(eventRows);
      results.push({ success: true, count: chunk.length, batchId: data.id });
    } catch (err) {
      console.error(`Exception in batch sending starting at index ${i}:`, err);
      results.push({ success: false, error: err.message });
    }
  }

  return { success: true, results };
}

/**
 * Sends a confirmation email for a booking, containing the QR ticket.
 * @param {string} email 
 * @param {object} bookingDetails 
 * @param {boolean} notifyAdmins - Whether to also send notification copy to internal staff (false for manual resends)
 */
export async function sendBookingEmail(email, bookingDetails, notifyAdmins = true) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping booking email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { 
    code, 
    customer_name, 
    tour_id, 
    date_str, 
    time_str, 
    guests, 
    total_paid,
    payment_method,
    allergies,
    celebration,
    comments,
    requires_invoice,
    rfc,
    razon_social,
    postal_code,
    regimen_fiscal,
    cfdi_use
  } = bookingDetails;
  
  const tourName = tour_id === 'diamante' ? 'Experiencia Casa Loy Diamante' : tour_id === 'platino' ? 'Experiencia Casa Loy Platino' : 'Experiencia Casa Loy Oro';
  const qrLink = `https://casaloy.com/?code=${code}&package=${encodeURIComponent(tourName)}&date=${date_str}&time=${encodeURIComponent(time_str)}&guests=${guests}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrLink)}`;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Confirmación de Reserva de Tour - Casa Loy</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          background-color: #fcf9f3;
          font-family: 'Montserrat', sans-serif;
          color: #1c1c18;
          -webkit-font-smoothing: antialiased;
        }
        .wrapper {
          width: 100%;
          table-layout: fixed;
          background-color: #fcf9f3;
          padding: 40px 0;
        }
        .card {
          width: 100%;
          max-width: 500px;
          margin: 0 auto;
          background-color: #ffffff;
          border: 1px solid #e5e2dc;
          padding: 40px;
          box-sizing: border-box;
          text-align: center;
        }
        .logo {
          max-height: 48px;
          width: auto;
          margin-bottom: 30px;
        }
        .title {
          font-family: 'Georgia', serif;
          font-size: 22px;
          color: #7d3f0f;
          margin-top: 0;
          margin-bottom: 10px;
          font-weight: normal;
          letter-spacing: 0.02em;
        }
        .subtitle {
          font-size: 14px;
          color: #53443a;
          margin-bottom: 30px;
          line-height: 1.5;
        }
        .qr-container {
          background-color: #fcf9f3;
          border: 1px dashed #d9c2b6;
          padding: 24px;
          margin-bottom: 30px;
          display: inline-block;
        }
        .qr-img {
          width: 180px;
          height: 180px;
          border: 4px solid #ffffff;
        }
        .code-text {
          display: block;
          font-family: monospace;
          font-size: 16px;
          font-weight: bold;
          color: #7d3f0f;
          margin-top: 12px;
          letter-spacing: 0.05em;
        }
        .qr-caption {
          display: block;
          font-size: 11px;
          color: #867369;
          margin-top: 4px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 600;
        }
        .details-table {
          width: 100%;
          border-top: 1px solid #f0eee8;
          margin-top: 20px;
          padding-top: 20px;
          font-size: 13px;
          text-align: left;
        }
        .details-row {
          padding: 8px 0;
        }
        .details-label {
          color: #867369;
          font-weight: bold;
        }
        .details-value {
          color: #1c1c18;
          text-align: right;
        }
        .footer {
          margin-top: 40px;
          border-top: 1px solid #f0eee8;
          padding-top: 24px;
          font-size: 11px;
          color: #867369;
          line-height: 1.6;
        }
      </style>
    </head>
    <body>
      <table class="wrapper" width="100%">
        <tr>
          <td>
            <div class="card">
              <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
              <h1 class="title">¡Tu Reservación de Tour está Confirmada!</h1>
              <p class="subtitle">Hola <strong>${customer_name}</strong>, tu lugar para vivir la <strong>${tourName}</strong> en Destilería Casa Loy ha sido confirmado con éxito. Presenta este comprobante de reservación y tu código QR al llegar a la hacienda.</p>
              
              <div class="qr-container">
                <img src="${qrCodeUrl}" alt="Código QR de Acceso" class="qr-img">
                <span class="code-text">${code}</span>
                <span class="qr-caption">Código de Reserva de Experiencia</span>
              </div>
              
              <table class="details-table" width="100%">
                <tr>
                  <td class="details-row details-label">Experiencia:</td>
                  <td class="details-row details-value"><strong>${tourName}</strong></td>
                </tr>
                <tr>
                  <td class="details-row details-label">Fecha:</td>
                  <td class="details-row details-value">${date_str}</td>
                </tr>
                <tr>
                  <td class="details-row details-label">Horario:</td>
                  <td class="details-row details-value">${time_str}</td>
                </tr>
                <tr>
                  <td class="details-row details-label">Visitantes:</td>
                  <td class="details-row details-value">${guests}</td>
                </tr>
                <tr>
                  <td class="details-row details-label">Total pagado:</td>
                  <td class="details-row details-value"><strong>$${total_paid} MXN</strong></td>
                </tr>
                <tr>
                  <td class="details-row details-label">Método de Pago:</td>
                  <td class="details-row details-value">${payment_method || 'No especificado'}</td>
                </tr>
                ${allergies ? `
                <tr>
                  <td class="details-row details-label">Alergias:</td>
                  <td class="details-row details-value">${allergies}</td>
                </tr>
                ` : ''}
                ${celebration ? `
                <tr>
                  <td class="details-row details-label">¿Celebras algo?:</td>
                  <td class="details-row details-value">${celebration}</td>
                </tr>
                ` : ''}
                ${comments ? `
                <tr>
                  <td class="details-row details-label">Comentarios:</td>
                  <td class="details-row details-value">${comments}</td>
                </tr>
                ` : ''}
              </table>

              ${requires_invoice ? `
              <div style="margin-top: 24px; border-top: 1px solid #f0eee8; padding-top: 20px; text-align: left; font-size: 13px;">
                <h4 style="color: #7d3f0f; font-family: 'Georgia', serif; font-size: 15px; margin: 0 0 10px 0; font-weight: normal; text-transform: uppercase; letter-spacing: 0.05em;">Datos de Facturación Fiscal</h4>
                <table width="100%">
                  <tr>
                    <td style="padding: 4px 0; color: #867369; font-weight: bold; width: 40%;">RFC:</td>
                    <td style="padding: 4px 0; color: #1c1c18; text-align: right;">${rfc}</td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; color: #867369; font-weight: bold;">Razón Social:</td>
                    <td style="padding: 4px 0; color: #1c1c18; text-align: right;">${razon_social}</td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; color: #867369; font-weight: bold;">Código Postal (CP):</td>
                    <td style="padding: 4px 0; color: #1c1c18; text-align: right;">${postal_code}</td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; color: #867369; font-weight: bold;">Régimen Fiscal:</td>
                    <td style="padding: 4px 0; color: #1c1c18; text-align: right; font-size: 11px;">${regimen_fiscal}</td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; color: #867369; font-weight: bold;">Uso de CFDI:</td>
                    <td style="padding: 4px 0; color: #1c1c18; text-align: right; font-size: 11px;">${cfdi_use}</td>
                  </tr>
                </table>
              </div>
              ` : ''}
              
              <div class="footer">
                <p>Ubicación: Carretera Ayotlán–Atotonilco km 6.5, Las Villas, Jalisco.</p>
                <p>Si tienes alguna duda o necesitas reagendar, contáctanos a través de WhatsApp o respondiendo a este correo.</p>
                <p>&copy; 2026 Casa Loy Tequilera. Todos los derechos reservados.</p>
              </div>
            </div>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    const fromEmail = getFromEmail();
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: `Confirmación de Reserva - ${tourName} (${code}) | Casa Loy Tequilera`,
      html: html,
    });

    // Send admin notification automatically to tour and invoicing departments (only for initial bookings, skipped on customer resends)
    if (notifyAdmins) {
      try {
        const adminEmails = ['turismo@casaloy.com', 'turismo2@casaloy.com', 'turismo3@casaloy.com', 'turismocasaloy@gmail.com'];
        if (requires_invoice) {
          adminEmails.push('cuentasporcobrar@casaloy.com');
        }

        const adminHtml = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; box-sizing: border-box; }
            .logo { max-height: 40px; width: auto; margin-bottom: 20px; display: block; }
            h2 { font-family: Georgia, serif; font-size: 20px; color: #8C4723; font-weight: normal; margin-top: 0; border-bottom: 1px solid #e5e2dc; padding-bottom: 15px; }
            .info-table { width: 100%; border-collapse: collapse; margin: 24px 0; }
            .info-table th { text-align: left; padding: 12px 8px; border-bottom: 1px solid #f0eee8; color: #8C4723; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; width: 35%; }
            .info-table td { padding: 12px 8px; border-bottom: 1px solid #f0eee8; font-size: 14px; color: #1c1c18; }
            .invoice-box { margin-top: 25px; padding: 20px; border: 1px dashed #d9c2b6; background-color: #fcf9f3; }
            .invoice-box h4 { margin: 0 0 12px 0; color: #8C4723; font-family: Georgia, serif; font-size: 15px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e5e2dc; padding-bottom: 5px; }
            .footer { font-size: 11px; color: #8a8a82; margin-top: 30px; border-top: 1px solid #e5e2dc; padding-top: 20px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
            <h2>Nueva Reserva de Tour Registrada</h2>
            <p>Se ha confirmado una nueva compra de tour a través de la plataforma web:</p>
            
            <table class="info-table">
              <tr><th>Código</th><td><strong>${code}</strong></td></tr>
              <tr><th>Cliente</th><td>${customer_name}</td></tr>
              <tr><th>Correo</th><td>${email}</td></tr>
              <tr><th>Experiencia</th><td>${tourName}</td></tr>
              <tr><th>Fecha</th><td>${date_str}</td></tr>
              <tr><th>Hora</th><td>${time_str}</td></tr>
              <tr><th>Visitantes</th><td>${guests} personas</td></tr>
              <tr><th>Monto pagado</th><td><strong>$${total_paid} MXN</strong></td></tr>
              <tr><th>Método de pago</th><td>${payment_method || 'No especificado'}</td></tr>
              ${allergies ? `<tr><th>Alergias</th><td>${allergies}</td></tr>` : ''}
              ${celebration ? `<tr><th>¿Celebra algo?</th><td>${celebration}</td></tr>` : ''}
              ${comments ? `<tr><th>Comentarios</th><td>${comments}</td></tr>` : ''}
            </table>

            ${requires_invoice ? `
              <div class="invoice-box">
                <h4>Datos de Facturación Solicitada</h4>
                <table width="100%" class="info-table" style="margin: 0;">
                  <tr><th style="padding: 6px 0; border: none; width: 35%;">RFC</th><td style="padding: 6px 0; border: none;">${rfc}</td></tr>
                  <tr><th style="padding: 6px 0; border: none; width: 35%;">Razón Social</th><td style="padding: 6px 0; border: none;">${razon_social}</td></tr>
                  <tr><th style="padding: 6px 0; border: none; width: 35%;">CP</th><td style="padding: 6px 0; border: none;">${postal_code}</td></tr>
                  <tr><th style="padding: 6px 0; border: none; width: 35%;">Régimen Fiscal</th><td style="padding: 6px 0; border: none; font-size: 12px;">${regimen_fiscal}</td></tr>
                  <tr><th style="padding: 6px 0; border: none; width: 35%;">Uso de CFDI</th><td style="padding: 6px 0; border: none; font-size: 12px;">${cfdi_use}</td></tr>
                </table>
              </div>
            ` : ''}
            
            <div class="footer">
              <p>Este correo ha sido generado automáticamente por el sistema de Casa Loy Tequilera.</p>
            </div>
          </div>
        </body>
        </html>
      `;

        await resend.emails.send({
          from: fromEmail,
          to: adminEmails,
          bcc: ['jgutierrez@casaloy.com'],
          subject: `Nueva Reserva Tour: ${code} - ${customer_name}`,
          html: adminHtml
        });
      } catch (adminMailErr) {
        console.error("Error sending notification copy to tour admin emails:", adminMailErr);
      }
    }

    if (error) {
      console.error("Resend API error sending booking email:", error);
      return { success: false, error };
    }
    return { success: true, messageId: data.id };
  } catch (err) {
    console.error("Exception sending booking email:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a notification email for a restaurant booking.
 * @param {object} bookingDetails 
 */
export async function sendRestaurantBookingEmail(bookingDetails) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping restaurant email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { code, customer_name, customer_phone, guests, date_str, time_str, reason } = bookingDetails;
  const fromEmail = getFromEmail();

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 30px; }
        h2 { color: #8C4723; border-bottom: 2px solid #8C4723; padding-bottom: 10px; margin-top: 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { text-align: left; padding: 10px; border-bottom: 1px solid #f0eee8; }
        th { color: #8C4723; }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Nueva Reserva - Restaurante 1937 Nativo</h2>
        <p>Se ha registrado una nueva reservación para el restaurante desde el sitio web.</p>
        <table>
          <tr>
            <th>ID de Reserva:</th>
            <td><strong>${code}</strong></td>
          </tr>
          <tr>
            <th>Cliente:</th>
            <td>${customer_name}</td>
          </tr>
          <tr>
            <th>Teléfono:</th>
            <td>${customer_phone}</td>
          </tr>
          <tr>
            <th>Fecha de Visita:</th>
            <td>${date_str}</td>
          </tr>
          <tr>
            <th>Hora de Visita:</th>
            <td>${time_str} hrs</td>
          </tr>
          <tr>
            <th>Invitados:</th>
            <td>${guests} personas</td>
          </tr>
          <tr>
            <th>Motivo:</th>
            <td>${reason}</td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: ['1937nativo@casaloy.com'],
      subject: `Nueva Reserva Restaurante: ${code} - ${customer_name}`,
      html: html,
    });

    if (error) {
      console.error("Resend API error sending restaurant booking email:", error);
      return { success: false, error };
    }
    return { success: true, messageId: data.id };
  } catch (err) {
    console.error("Exception sending restaurant email:", err);
    return { success: false, error: err.message };
  }
}

export async function sendMaquilaLeadEmail(leadDetails) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping maquila lead email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { name, company, email, lada, phone, profile, solution, objective, stage, volume, lang, origin, comments } = leadDetails;
  const isEn = String(lang || '').toLowerCase() === 'en';
  const phoneDisplay = phone ? (lada ? `+${lada} ${phone}` : phone) : 'No proporcionado';

  // 1. Email for the administrator
  const adminHtml = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; }
        h2 { font-family: Georgia, serif; font-size: 22px; color: #8C4723; font-weight: normal; margin-top: 0; }
        .lead-info { width: 100%; border-collapse: collapse; margin: 24px 0; }
        .lead-info th { text-align: left; padding: 12px 8px; border-bottom: 1px solid #e5e2dc; color: #8C4723; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; width: 35%; }
        .lead-info td { padding: 12px 8px; border-bottom: 1px solid #e5e2dc; font-size: 14px; color: #1c1c18; }
        .footer { font-size: 11px; color: #8a8a82; margin-top: 30px; border-top: 1px solid #e5e2dc; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>Nuevo Lead B2B — Maquila / Private Label</h2>
        <p>Se ha recibido un nuevo prospecto calificado desde el sitio web de Casa Loy Tequilera (${isEn ? 'Inglés' : 'Español'}):</p>
        
        <table class="lead-info">
          <tr><th>Nombre</th><td>${name}</td></tr>
          <tr><th>Empresa / Marca</th><td>${company || 'No especificada'}</td></tr>
          <tr><th>Correo</th><td>${email}</td></tr>
          <tr><th>Teléfono / WhatsApp</th><td>${phoneDisplay}</td></tr>
          ${profile ? `<tr><th>Perfil</th><td>${profile}</td></tr>` : ''}
          <tr><th>Proyecto / Solución</th><td>${solution || 'No especificado'}</td></tr>
          ${volume ? `<tr><th>Volumen Estimado</th><td>${volume}</td></tr>` : ''}
          ${objective ? `<tr><th>Objetivo</th><td>${objective}</td></tr>` : ''}
          ${stage ? `<tr><th>Etapa</th><td>${stage}</td></tr>` : ''}
          ${origin ? `<tr><th>Origen</th><td>${origin}</td></tr>` : ''}
          ${comments ? `<tr><th>Detalles / UTMs</th><td>${comments}</td></tr>` : ''}
        </table>
        
        <div class="footer">
          <p>Este correo fue generado automáticamente por la plataforma web de Casa Loy Tequilera.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // 2. Email for the customer/client (Bilingual ES/EN)
  const clientHtml = isEn ? `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; }
        h2 { font-family: Georgia, serif; font-size: 24px; color: #8C4723; font-weight: normal; margin-top: 0; text-align: center; }
        p { font-size: 15px; line-height: 1.6; color: #3e3e38; }
        .details-box { background-color: #fcf9f3; border: 1px solid #e5e2dc; padding: 20px; margin: 24px 0; }
        .details-title { font-weight: bold; color: #8C4723; margin-bottom: 8px; font-size: 12px; text-transform: uppercase; }
        .footer { font-size: 12px; color: #8a8a82; margin-top: 30px; text-align: center; border-top: 1px solid #e5e2dc; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>We Received Your Tequila Project Inquiry, ${name}</h2>
        <p>Thank you for reaching out to <strong>Casa Loy Tequilera (NOM 1633)</strong> regarding <strong>${company || 'your tequila project'}</strong>.</p>
        
        <p>A Private Label &amp; Bulk specialist from our distillery in the Highlands of Jalisco is reviewing your requirements for <strong>${solution || 'Private Label Tequila'}</strong> and will contact you within <strong>24 business hours</strong> at <strong>${email}</strong> with MOQ options, production timelines, and next steps under NDA.</p>
        
        <div class="details-box">
          <div class="details-title">Summary of Your Request:</div>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Solution:</strong> ${solution || 'Private Label Tequila'}</p>
          ${volume ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Estimated Volume:</strong> ${volume}</p>` : ''}
          ${objective ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Main Objective:</strong> ${objective}</p>` : ''}
          ${stage ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Project Stage:</strong> ${stage}</p>` : ''}
        </div>

        <p>Need faster assistance? You can reply directly to this email or schedule a 30-minute technical call directly on our website.</p>
        
        <div class="footer">
          <p>&copy; 2026 Casa Loy Tequilera · NOM 1633 · Ayotlán, Jalisco, Mexico.</p>
        </div>
      </div>
    </body>
    </html>
  ` : `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; }
        h2 { font-family: Georgia, serif; font-size: 24px; color: #8C4723; font-weight: normal; margin-top: 0; text-align: center; }
        p { font-size: 15px; line-height: 1.6; color: #3e3e38; }
        .details-box { background-color: #fcf9f3; border: 1px solid #e5e2dc; padding: 20px; margin: 24px 0; }
        .details-title { font-weight: bold; color: #8C4723; margin-bottom: 8px; font-size: 12px; text-transform: uppercase; }
        .footer { font-size: 12px; color: #8a8a82; margin-top: 30px; text-align: center; border-top: 1px solid #e5e2dc; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>¡Recibimos tu solicitud de proyecto, ${name}!</h2>
        <p>Hemos recibido los detalles de tu proyecto para <strong>${company || 'tu marca de tequila'}</strong> en <strong>Casa Loy Tequilera (NOM 1633)</strong>.</p>
        
        <p>Un especialista comercial y técnico de nuestra destilería en Los Altos de Jalisco revisará tus especificaciones para <strong>${solution || 'Marca Privada de Tequila'}</strong> y se pondrá en contacto contigo en menos de <strong>24 horas hábiles</strong> al correo <strong>${email}</strong> con rangos de MOQ, cronograma y próximos pasos bajo convenio de confidencialidad (NDA).</p>
        
        <div class="details-box">
          <div class="details-title">Resumen de tu solicitud:</div>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Solución:</strong> ${solution || 'Marca Privada de Tequila'}</p>
          ${volume ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Volumen estimado:</strong> ${volume}</p>` : ''}
          ${objective ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Objetivo principal:</strong> ${objective}</p>` : ''}
          ${stage ? `<p style="margin: 4px 0; font-size: 13px;"><strong>Etapa actual:</strong> ${stage}</p>` : ''}
        </div>

        <p>Si deseas agendar directamente una videollamada técnica, puedes hacerlo en nuestra sección de agenda en el sitio web o responder directamente a este correo.</p>
        
        <div class="footer">
          <p>&copy; 2026 Casa Loy Tequilera · NOM 1633 · Ayotlán, Jalisco, México.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const fromEmail = getFromEmail();
    // Send to admin
    await resend.emails.send({
      from: fromEmail,
      to: ['fquintana@casaloy.com'],
      cc: ['luisloyb@casaloy.com'],
      subject: `Nuevo Lead Maquila (${isEn ? 'EN' : 'ES'}) - ${company || name}`,
      html: adminHtml,
    });

    // Send to client/lead
    const { data: clientRes, error: clientErr } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: isEn ? `We received your tequila project inquiry - Casa Loy (NOM 1633)` : `Recibimos tu solicitud de marca - Casa Loy (NOM 1633)`,
      html: clientHtml,
    });

    if (clientErr) {
      console.error("Resend error sending confirmation to client:", clientErr);
    }

    return { success: true };
  } catch (err) {
    console.error("Exception in sendMaquilaLeadEmail:", err);
    return { success: false, error: err.message };
  }
}

export async function sendAlliancesLeadEmail(leadDetails) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping alliances lead email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { name, company, email, lada, phone, market, message } = leadDetails;

  // Market label mapping
  const marketLabels = {
    mx: 'México',
    usa: 'Estados Unidos (USA)',
    hk: 'Hong Kong',
    co: 'Colombia',
    gt: 'Guatemala',
    other: 'Otro / Internacional'
  };
  const marketName = marketLabels[market?.toLowerCase()] || market || 'No especificado';

  // 1. Email for the administrator
  const adminHtml = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; }
        h2 { font-family: Georgia, serif; font-size: 22px; color: #8C4723; font-weight: normal; margin-top: 0; }
        .lead-info { width: 100%; border-collapse: collapse; margin: 24px 0; }
        .lead-info th { text-align: left; padding: 12px 8px; border-bottom: 1px solid #e5e2dc; color: #8C4723; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; width: 35%; }
        .lead-info td { padding: 12px 8px; border-bottom: 1px solid #e5e2dc; font-size: 14px; color: #1c1c18; }
        .footer { font-size: 11px; color: #8a8a82; margin-top: 30px; border-top: 1px solid #e5e2dc; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>Nueva Solicitud - Alianza Comercial / Distribución</h2>
        <p>Se ha recibido una propuesta de alianza comercial a través del formulario "Vende nuestros productos":</p>
        
        <table class="lead-info">
          <tr><th>Nombre</th><td>${name}</td></tr>
          <tr><th>Empresa / Establecimiento</th><td>${company}</td></tr>
          <tr><th>Correo</th><td>${email}</td></tr>
          <tr><th>Teléfono</th><td>+${lada} ${phone}</td></tr>
          <tr><th>Mercado de Interés</th><td><strong>${marketName}</strong></td></tr>
          <tr><th>Mensaje</th><td>${message ? message.replace(/\n/g, '<br />') : 'Sin mensaje adicional'}</td></tr>
        </table>
        
        <div class="footer">
          <p>Este correo fue generado automáticamente por la plataforma web de Casa Loy Tequilera.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // 2. Email for the customer/client
  const clientHtml = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; }
        h2 { font-family: Georgia, serif; font-size: 24px; color: #8C4723; font-weight: normal; margin-top: 0; text-align: center; }
        p { font-size: 15px; line-height: 1.6; color: #3e3e38; }
        .details-box { background-color: #fcf9f3; border: 1px solid #e5e2dc; padding: 20px; margin: 24px 0; }
        .details-title { font-weight: bold; color: #8C4723; margin-bottom: 8px; font-size: 12px; text-transform: uppercase; }
        .footer { font-size: 12px; color: #8a8a82; margin-top: 30px; text-align: center; border-top: 1px solid #e5e2dc; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>¡Gracias por tu interés en Casa Loy, ${name}!</h2>
        <p>Hemos recibido tu solicitud para comercializar nuestros productos en nombre de <strong>${company}</strong> para el mercado de <strong>${marketName}</strong>.</p>
        
        <p>Un miembro de nuestro equipo comercial revisará la información de tu establecimiento y se pondrá en contacto contigo a la brevedad al teléfono <strong>+${lada} ${phone}</strong> o por este medio para conversar sobre las oportunidades de distribución, catálogos de precios y requisitos de comercialización.</p>
        
        <div class="details-box">
          <div class="details-title">Resumen de tu solicitud:</div>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Empresa:</strong> ${company}</p>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Mercado de Interés:</strong> ${marketName}</p>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Correo de contacto:</strong> ${email}</p>
        </div>

        <p>Agradecemos tu interés en llevar la herencia y excelencia de Casa Loy a tu mercado.</p>
        
        <div class="footer">
          <p>&copy; 2026 Casa Loy Tequilera. Todos los derechos reservados.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const fromEmail = getFromEmail();
    const adminEmail = process.env.ALLIANCES_LEADS_EMAIL || 'contacto@casaloy.com';

    // Send to admin
    await resend.emails.send({
      from: fromEmail,
      to: adminEmail,
      subject: `Nueva Propuesta de Distribución (${marketName}) - ${company}`,
      html: adminHtml,
    });

    // Send to client/lead
    const { data: clientRes, error: clientErr } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: `Recibimos tu solicitud de distribución - Casa Loy`,
      html: clientHtml,
    });

    if (clientErr) {
      console.error("Resend error sending alliances confirmation to client:", clientErr);
    }

    return { success: true };
  } catch (err) {
    console.error("Exception in sendAlliancesLeadEmail:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a temporary password reset email.
 */
export async function sendPasswordResetEmail(email, tempPassword) {
  if (!resend) {
    console.warn("Resend client not configured.");
    return { success: false, error: "Resend not initialized" };
  }
  const fromEmail = getFromEmail();
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 30px; }
        h2 { color: #8C4723; border-bottom: 2px solid #8C4723; padding-bottom: 10px; margin-top: 0; }
        .pass-box { background: #fdfbf8; border: 1px dashed #8C4723; padding: 15px; text-align: center; font-size: 20px; font-family: monospace; letter-spacing: 2px; font-weight: bold; color: #8C4723; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Restablecimiento de Contraseña - Casa Loy</h2>
        <p>Se ha solicitado un restablecimiento de contraseña para tu cuenta de personal en el Panel Administrador.</p>
        <p>Tu contraseña temporal de acceso es:</p>
        <div class="pass-box">${tempPassword}</div>
        <p>Te recomendamos iniciar sesión con esta contraseña y cambiarla inmediatamente desde la pestaña <strong>Personal</strong> del Panel.</p>
        <p style="color: #a09d95; font-size: 11px; margin-top: 20px;">Si no solicitaste este cambio, por favor notifícalo al Administrador del sistema.</p>
      </div>
    </body>
    </html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: 'Nueva Contraseña Temporal - Panel Casa Loy',
      html: html,
    });
    if (error) {
      console.error("Resend error sending reset email:", error);
      return { success: false, error };
    }
    return { success: true };
  } catch (err) {
    console.error("Exception in sendPasswordResetEmail:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a notification email to HR when someone applies to a job opening or submits a spontaneous profile.
 * @param {object} appDetails 
 */
export async function sendJobApplicationEmail(appDetails) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping job application email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { name, email, phone, cv_name, cv_url, cv_base64, job_title, is_spontaneous } = appDetails;
  const fromEmail = getFromEmail();

  // Determine if this is a general spontaneous talent pool registration or applying to a specific job opening
  const isSpontaneousProfile = Boolean(
    is_spontaneous || 
    !job_title || 
    job_title.toLowerCase().includes('espont') || 
    job_title.toLowerCase().includes('cartera') || 
    job_title.toLowerCase().includes('sin vacante') ||
    job_title.toLowerCase().includes('general')
  );

  const emailSubject = isSpontaneousProfile
    ? `[Cartera de Talento / Dejó su CV] ${name}`
    : `[Postulación a Vacante: ${job_title}] ${name}`;

  const headingTitle = isSpontaneousProfile
    ? `Nuevo CV Registrado en Cartera de Talento`
    : `Nueva Postulación a Vacante: ${job_title}`;

  const infoBanner = isSpontaneousProfile
    ? `
      <div style="background-color: #fbf6ef; border: 1px solid #ebd5be; border-left: 4px solid #8C4723; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <div style="color: #8C4723; font-weight: bold; font-size: 14px; margin-bottom: 4px;">
          📌 Registro en Bolsa de Trabajo (Sin vacante específica)
        </div>
        <div style="color: #4a453e; font-size: 13px; line-height: 1.5;">
          El candidato <strong>no se postuló a una vacante activa</strong>; dejó su currículum de manera voluntaria a través del formulario web para formar parte de la <strong>Cartera de Talento de Casa Loy</strong> y ser considerado en futuras oportunidades laborales afines a su perfil.
        </div>
      </div>
    `
    : `
      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <div style="color: #166534; font-weight: bold; font-size: 14px; margin-bottom: 4px;">
          💼 Postulación para Vacante Abierta
        </div>
        <div style="color: #14532d; font-size: 13px; line-height: 1.5;">
          El candidato ha aplicado formalmente para la posición: <strong>${job_title}</strong>.
        </div>
      </div>
    `;

  const tipoRegistro = isSpontaneousProfile
    ? "Cartera de Talento General (CV para futuras vacantes)"
    : "Postulación a Vacante Activa";

  const vacanteDetalle = isSpontaneousProfile
    ? "Ninguna (Registro proactivo / Bolsa General)"
    : `<strong>${job_title}</strong>`;

  const cvDownloadSection = cv_url
    ? `
      <table border="0" cellspacing="0" cellpadding="0" style="margin-top: 10px;">
        <tr>
          <td align="center" bgcolor="#8C4723" style="background-color: #8C4723; border-radius: 4px; padding: 10px 20px;">
            <a href="${cv_url}" target="_blank" style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 12px; color: #ffffff !important; text-decoration: none !important; font-weight: bold; display: inline-block; text-transform: uppercase; letter-spacing: 0.06em;">
              <span style="color: #ffffff !important; text-decoration: none !important; font-weight: bold;">📄 VER / DESCARGAR CURRÍCULUM ONLINE</span>
            </a>
          </td>
        </tr>
      </table>
      <div style="font-size: 11px; color: #78716c; margin-top: 8px;">
        * El archivo también se encuentra adjunto físicamente a este correo.
      </div>
    `
    : `
      <div style="font-size: 11px; color: #78716c; margin-top: 6px;">
        * Archivo adjunto a este correo para su consulta.
      </div>
    `;

  const cellHeaderStyle = "text-align: left; padding: 12px 10px; border-bottom: 1px solid #f0eee8; color: #8C4723; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; width: 35%; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;";
  const cellDataStyle = "text-align: left; padding: 12px 10px; border-bottom: 1px solid #f0eee8; font-size: 14px; color: #1c1c18; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;";

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 40px; box-sizing: border-box; }
        .logo { max-height: 40px; width: auto; margin-bottom: 20px; display: block; }
        h2 { font-family: Georgia, serif; font-size: 20px; color: #8C4723; font-weight: normal; margin-top: 0; border-bottom: 1px solid #e5e2dc; padding-bottom: 15px; }
        .info-table { width: 100%; border-collapse: collapse; margin: 24px 0; }
        .footer { font-size: 11px; color: #8a8a82; margin-top: 30px; border-top: 1px solid #e5e2dc; padding-top: 20px; text-align: center; }
        a.btn-white, a.btn-white span { color: #ffffff !important; text-decoration: none !important; }
      </style>
    </head>
    <body>
      <div class="container">
        <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
        <h2>${headingTitle}</h2>
        
        ${infoBanner}
        
        <table class="info-table" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse; margin: 24px 0;">
          <tr>
            <th style="${cellHeaderStyle}">Nombre</th>
            <td style="${cellDataStyle}"><strong>${name}</strong></td>
          </tr>
          <tr>
            <th style="${cellHeaderStyle}">Correo</th>
            <td style="${cellDataStyle}"><a href="mailto:${email}" style="color: #8C4723; text-decoration: underline;">${email}</a></td>
          </tr>
          <tr>
            <th style="${cellHeaderStyle}">Teléfono</th>
            <td style="${cellDataStyle}">${phone}</td>
          </tr>
          <tr>
            <th style="${cellHeaderStyle}">Tipo de Solicitud</th>
            <td style="${cellDataStyle}"><strong>${tipoRegistro}</strong></td>
          </tr>
          <tr>
            <th style="${cellHeaderStyle}">Vacante / Interés</th>
            <td style="${cellDataStyle}">${vacanteDetalle}</td>
          </tr>
          <tr>
            <th style="${cellHeaderStyle}">Currículum Vitae</th>
            <td style="${cellDataStyle}">
              <div style="font-weight: 600; color: #1c1c18; margin-bottom: 4px;">📎 ${cv_name || 'Curriculum Vitae'}</div>
              ${cvDownloadSection}
            </td>
          </tr>
        </table>
        
        <div class="footer">
          <p>Este correo ha sido generado automáticamente por el sistema de Casa Loy Tequilera.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // Prepare attachments array for Resend
  const attachments = [];
  if (cv_base64) {
    const fileExtension = (cv_name && cv_name.split('.').pop()?.toLowerCase()) || 'pdf';
    attachments.push({
      filename: cv_name || 'Curriculum_Vitae.pdf',
      content: Buffer.from(cv_base64, 'base64'),
      contentType: fileExtension === 'pdf' ? 'application/pdf' : 'application/octet-stream'
    });
  }

  try {
    const emailPayload = {
      from: fromEmail,
      to: ['rh@casaloy.com'],
      bcc: ['jgutierrez@casaloy.com', 'reclutamiento@teknoagrox.com'],
      subject: emailSubject,
      html: html,
    };

    if (attachments.length > 0) {
      emailPayload.attachments = attachments;
    }

    const { data, error } = await resend.emails.send(emailPayload);

    if (error) {
      console.error("Resend API error sending job application email:", error);
      return { success: false, error };
    }
    return { success: true, messageId: data?.id };
  } catch (err) {
    console.error("Exception in sendJobApplicationEmail:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Sends an automated confirmation email to the applicant acknowledging receipt of their CV/application,
 * clarifying that their profile is saved in the talent bank without committing to individualized follow-up.
 * @param {object} candidateDetails
 */
export async function sendCandidateConfirmationEmail(candidateDetails) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping candidate confirmation email.");
    return { success: false, error: "Resend not initialized" };
  }

  const { name, email, job_title, is_spontaneous } = candidateDetails;
  const fromEmail = getFromEmail();

  const isSpontaneousProfile = Boolean(
    is_spontaneous || 
    !job_title || 
    job_title.toLowerCase().includes('espont') || 
    job_title.toLowerCase().includes('cartera') || 
    job_title.toLowerCase().includes('sin vacante') ||
    job_title.toLowerCase().includes('general')
  );

  const subject = isSpontaneousProfile
    ? `Hemos recibido tu información | Casa Loy Tequilera`
    : `Hemos recibido tu postulación: ${job_title} | Casa Loy Tequilera`;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #fcf9f3; color: #1c1c18; padding: 24px 16px; margin: 0; }
        .container { max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 44px 36px; box-sizing: border-box; }
        .logo-box { text-align: center; margin-bottom: 32px; }
        .logo { max-height: 44px; width: auto; margin: 0 auto; display: inline-block; }
        .greeting { font-size: 16px; color: #1c1c18; margin-bottom: 20px; }
        p { font-size: 14px; line-height: 1.7; color: #374151; margin: 16px 0; }
        .disclaimer-auto { font-size: 12px; font-style: italic; color: #78716c; margin: 28px 0 20px 0; text-align: center; }
        .signature-box { border-top: 1px solid #e5e2dc; padding-top: 22px; margin-top: 24px; text-align: center; }
        .team-title { font-size: 14px; color: #1c1c18; margin-bottom: 10px; font-weight: bold; text-align: center; }
        .security-notice { font-size: 11px; color: #8a8a82; line-height: 1.5; margin: 0; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo-box">
          <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo">
        </div>
        
        <p class="greeting">Hola <strong>${name}</strong>:</p>
        
        <p>Agradecemos tu interés en <strong>Casa Loy Tequilera</strong>. Hemos recibido correctamente tu CV y tus datos, los cuales han sido integrados a nuestra <strong>Base de datos de Talento</strong>.</p>
        
        <p>Tu información permanecerá disponible para ser considerada en oportunidades profesionales que correspondan con tu perfil y experiencia.</p>
        
        <p>En caso de que exista una oportunidad alineada con tu trayectoria, nuestro equipo se pondrá en contacto contigo para dar seguimiento al proceso correspondiente.</p>
        
        <p class="disclaimer-auto" style="text-align: center; font-size: 12px; font-style: italic; color: #78716c; margin: 28px 0 20px 0;"><em>Este es un acuse de recibo automático; por favor, no respondas a este correo.</em></p>
        
        <div class="signature-box" style="border-top: 1px solid #e5e2dc; padding-top: 22px; margin-top: 24px; text-align: center;">
          <div class="team-title" style="font-size: 14px; color: #1c1c18; margin-bottom: 10px; font-weight: bold; text-align: center;">Equipo de Talento y Selección | Casa Loy Tequilera</div>
          <p class="security-notice" style="font-size: 11px; color: #8a8a82; line-height: 1.5; margin: 0; text-align: center;"><strong>Aviso de seguridad:</strong> Las vacantes oficiales de Casa Loy se publican únicamente en nuestro sitio web, LinkedIn e Indeed.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: subject,
      html: html,
    });

    if (error) {
      console.error("Resend error sending candidate confirmation email:", error);
      return { success: false, error };
    }
    return { success: true, messageId: data?.id };
  } catch (err) {
    console.error("Exception in sendCandidateConfirmationEmail:", err);
    return { success: false, error: err.message };
  }
}

export async function sendMaquilaFollowUpEmail(name, email) {
  if (!resend) {
    console.warn("Resend client not configured. Skipping maquila follow-up email.");
    return { success: false, error: "Resend not initialized" };
  }

  const fromEmail = getFromEmail();
  
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: 'Georgia', 'Times New Roman', serif; background-color: #fcf9f3; color: #1c1c18; padding: 30px 20px; margin: 0; text-align: center; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e2dc; padding: 48px; box-sizing: border-box; text-align: center; }
        .logo-container { text-align: center; margin-bottom: 40px; }
        .logo { max-height: 48px; width: auto; }
        p { font-size: 16px; line-height: 1.8; color: #2F403E; margin-bottom: 24px; text-align: center; }
        .salutation { font-size: 18px; font-weight: bold; color: #1c1c18; margin-bottom: 20px; }
        .btn-container { text-align: center; margin: 36px 0; }
        .btn-cal { background-color: #8C4723; color: #ffffff !important; padding: 14px 32px; text-decoration: none; font-family: 'Montserrat', 'Helvetica', 'Arial', sans-serif; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.2em; display: inline-block; transition: background-color 0.3s ease; }
        .signature { font-family: 'Georgia', serif; font-size: 16px; color: #1c1c18; margin-top: 30px; margin-bottom: 0; font-weight: bold; }
        .footer { font-family: 'Montserrat', 'Helvetica', 'Arial', sans-serif; font-size: 10px; color: #8a8a82; margin-top: 40px; text-align: center; border-top: 1px solid #e5e2dc; padding-top: 24px; letter-spacing: 0.1em; text-transform: uppercase; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo-container">
          <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsI1CK1zDTaSkEhtFNd7gFs0Br7ZXW2rKE6mtXNlOgTpveNdFqRSK2aREIwDEFz2pNbAMxdM8OBUebW2gToScRYF1Q-TmhbHUos5e3w1fOey3coasOccOtVC4bzvDGydMpNF2wf6Q6Mt3FsJZRCihsNaG2kM2hluZ5hkMnIRqzGfCNnIgQCUk8l3pxlAgWZcH9ZqrbWcx3BD1-oHbu3TuTW9SKgwmqAzXcaSv6qTNhx6pJvTmykqnAVLEaPpvw8UHbNpl7z0SLcNA7" alt="Casa Loy Tequilera" class="logo" />
        </div>
        <p class="salutation">Hola ${name},</p>
        <p>Soy de Casa Loy Tequilera. Qué gusto conocerte ayer.</p>
        <p>Retomando lo que platicamos sobre tu proyecto de tequila, quisiera ayudarte a aterrizar la mejor opción para ti. ¿Te parece si coordinamos una breve llamada para conocer los detalles?</p>
        <div class="btn-container">
          <a href="https://cal.com/internationalcasaloy/" class="btn-cal" target="_blank">AGENDA UNA LLAMADA</a>
        </div>
        <p>Quedo a tus órdenes,</p>
        <p class="signature">Casa Loy Tequilera</p>
        <div class="footer">
          <p>&copy; 2026 Casa Loy Tequilera. Todos los derechos reservados.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: `Retomando tu proyecto de tequila - Casa Loy`,
      html: htmlContent,
    });

    if (error) {
      console.error("Resend error sending follow-up email:", error);
      return { success: false, error };
    }
    return { success: true, messageId: data?.id };
  } catch (err) {
    console.error("Exception in sendMaquilaFollowUpEmail:", err);
    return { success: false, error: err.message };
  }
}

