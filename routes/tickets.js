import express from 'express';
import { supabase } from '../supabase.js';
import  adminMiddleware   from '../middlewares/adminMiddleware.js';
const router = express.Router();

/* CREATE TICKET */
router.post('/create', async (req, res) => {
  const {
    customer_name,
    phone,
    address,
    product_type,
    issue,
  } = req.body;

  // basic validation
  if (!customer_name || !phone || !address || !product_type || !issue) {
    return res.status(400).json({
      message: 'All fields are required'
    });
  }

  const { data, error } = await supabase
    .from('tickets')
    .insert([
      {
        customer_name,
        phone,
        address,
        product_type,
        issue
        // ticket_number auto-generate hoga (trigger se)
        // status default = open
      }
    ])
    .select()
    .single();

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  res.status(201).json({
    message: 'Ticket created successfully',
    ticket_number: data.ticket_number,
    status: data.status,
    data
  });
});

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
router.delete('/:ticketId',adminMiddleware, async (req, res) => {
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
