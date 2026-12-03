import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface OrderData {
  orderId: string;
  customerName: string;
  customerPhone: string;
  items: Array<{ name: string; quantity: number }>;
  totalAmount: number;
  paymentMethod: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const order: OrderData = await req.json();

    // Validate required fields
    if (!order.customerPhone || !order.customerName || !order.totalAmount) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Format WhatsApp message
    const itemsList = order.items
      .map((item) => `${item.name} x${item.quantity}`)
      .join("\n");

    const message = `
☕ NOVO PEDIDO
━━━━━━━━━━━━━━━━
Cliente: ${order.customerName}
ID Pedido: ${order.orderId.substring(0, 8)}

Itens:
${itemsList}

Total: R$ ${order.totalAmount.toFixed(2)}
Pagamento: ${order.paymentMethod.toUpperCase()}

Status: 🟡 Novo Pedido
━━━━━━━━━━━━━━━━
Obrigado pela compra! ☕
    `.trim();

    // NOTE: In production, integrate with WhatsApp Business API
    // This would use Twilio, WhatsApp Official API, or similar service
    // For now, we're logging the message

    console.log("WhatsApp Message to send:", {
      phone: order.customerPhone,
      message: message,
    });

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        message: "WhatsApp notification prepared",
        phone: order.customerPhone,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
