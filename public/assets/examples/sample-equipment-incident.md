# Sample equipment incident

This is a fictional record for the MemOS documentation example.

## Workshop PMT boot pressure startup test

- **Location:** PM1 workshop
- **Test date:** 2024-07-20
- **Symptom:** The drive could not start because the edge pressures on both sides did not reach the 2.5 bar interlock threshold.

## Diagnosis

The PLC output signals, hydraulic lines and valves checked out normally. The fault was traced to a poor connection at the negative terminal of the proportional valve's 24 V DC power supply in the PLC cabinet. The connection used a short jumper on the terminal block.

## Resolution and follow-up

After the negative supply leads were reconnected in parallel, the equipment returned to normal operation.

Recommended follow-up: replace the affected terminal blocks in batches, inspect instruments whose service life is uncertain, and check shared buses and power supplies first when similar faults appear across multiple components.
