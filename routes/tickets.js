import express from 'express';
import { supabase } from '../supabase.js';
import  requireRole   from '../middlewares/requireRole.js';
import authMiddleware from '../middlewares/authMiddleware.js';
const router = express.Router();

/* CREATE TICKET */
router.post(
  "/create",
  authMiddleware,
  requireRole("admin")||requireRole("staff"), 

  async (req, res) => {

    try {

      const {
        customer_name,
        phone,
        address,
        product_type,
        issue,
        amc_id, // 👈 NEW
      } = req.body;

      // validation
      if (!customer_name || !phone || !address || !product_type || !issue) {
        return res.status(400).json({
          message: "All fields are required",
        });
      }

      const { data, error } = await supabase
        .from("tickets")
        .insert([
          {
            customer_name,
            phone,
            address,
            product_type,
            issue,
            amc_id: amc_id || null, // 👈 IMPORTANT
          },
        ])
        .select()
        .single();

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      res.status(201).json({
        message: "✅ Ticket created successfully",
        ticket_number: data.ticket_number,
        status: data.status,
        data,
      });

    } catch (err) {

      console.error("Create ticket error:", err);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);



router.get(
  "/all",
 authMiddleware,
  requireRole('admin'),
  async (req, res) => {

    const { data, error } = await supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  }
);

//updating status
router.put('/:ticketId/status', async (req, res) => {
  const { ticketId } = req.params;
  const { status, staff_id } = req.body;

  // validation
  if (!ticketId || !status || !staff_id) {
    return res.status(400).json({
      message: 'ticketId, status and staff_id are required'
    });
  }

  try {
    // 1️⃣ Update current status in tickets table
    const { error: ticketError } = await supabase
      .from('tickets')
      .update({ status })
      .eq('id', ticketId);

    if (ticketError) {
      return res.status(400).json({
        message: 'Invalid status or ticket not found'
      });
    }

    // 2️⃣ Insert status log (history)
    const { error: logError } = await supabase
      .from('ticket_status_logs')
      .insert([
        {
          ticket_id: ticketId,
          status,
          updated_by_staff_id: staff_id
        }
      ]);

    if (logError) {
        console.error('LOG INSERT ERROR =>', logError);
      return res.status(500).json({
        message: 'Status updated but log failed'
      });
    }

    res.json({
      message: 'Ticket status updated successfully'
    });

  } catch (err) {
    res.status(500).json({
      message: 'Server error'
    });
  }
});


// delete ticket permanently
router.delete('/:ticketId',requireRole('admin'), async (req, res) => {
    const { ticketId } = req.params;
    const { error } = await supabase
      .from('tickets')
      .delete()
      .eq('id', ticketId);

    if (error) {
      return res.status(500).json({ message: error.message });
    }

    res.json({
      message: 'Ticket and all related logs deleted permanently'
    });
  }
);


export default router;
