import { Panel } from '@wordpress/components';
import { __ } from "@wordpress/i18n";
import getList, { createNewField } from '../../list-functions';
import AddFieldContent from '../AddFieldContent';

const AddFieldPanel = () => {
	const insertField = getList( 'root' )( state => state.insertField );

	return (
		<Panel header={ __( 'Add a new field', 'meta-box-builder' ) } className="mb-panel mb-panel--add">
			<AddFieldContent addField={ type => insertField( createNewField( type ) ) } className='mb-panel__inner' />
		</Panel>
	);
};

export default AddFieldPanel;